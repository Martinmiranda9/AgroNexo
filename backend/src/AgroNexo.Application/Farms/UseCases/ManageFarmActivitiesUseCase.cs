using AgroNexo.Application.Common.Models;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// Actividades, órdenes de trabajo y tareas del campo. Todo el equipo ve y registra actividades y tareas; las órdenes
/// agronómicas (con responsable, fecha planificada o insumos) las crean el productor dueño y el agrónomo. La corrige o
/// la borra el dueño o quien la registró; el estado lo cambia además su responsable. Las tareas privadas solo las ven el
/// dueño, quien la creó y su responsable: para el resto no existen (404).
/// </summary>
public class ManageFarmActivitiesUseCase : IManageFarmActivitiesUseCase
{
    private readonly IFarmAccessService _farmAccessService;
    private readonly IFarmActivityRepository _farmActivityRepository;
    private readonly ICampaignRepository _campaignRepository;
    private readonly ILotRepository _lotRepository;
    private readonly IFarmMemberRepository _farmMemberRepository;
    private readonly IFarmActivityResponseFactory _responseFactory;
    private readonly IUnitOfWork _unitOfWork;

    public ManageFarmActivitiesUseCase(
        IFarmAccessService farmAccessService,
        IFarmActivityRepository farmActivityRepository,
        ICampaignRepository campaignRepository,
        ILotRepository lotRepository,
        IFarmMemberRepository farmMemberRepository,
        IFarmActivityResponseFactory responseFactory,
        IUnitOfWork unitOfWork)
    {
        _farmAccessService = farmAccessService;
        _farmActivityRepository = farmActivityRepository;
        _campaignRepository = campaignRepository;
        _lotRepository = lotRepository;
        _farmMemberRepository = farmMemberRepository;
        _responseFactory = responseFactory;
        _unitOfWork = unitOfWork;
    }

    public async Task<PagedResult<FarmActivityResponse>> ListAsync(Guid farmId, FarmActivityFilterRequest filter, string firebaseUid, CancellationToken cancellationToken = default)
    {
        filter ??= new FarmActivityFilterRequest();
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);

        var pageNumber = Math.Max(1, filter.PageNumber);
        var pageSize = Math.Clamp(filter.PageSize, 1, 50);
        var query = new FarmActivityQuery(
            filter.CampaignId, filter.LotId, filter.Status, filter.Type, filter.AssigneeMemberId, filter.From, filter.To);
        var (items, total) = await _farmActivityRepository.GetPagedAsync(farmId, query, access.Viewer, pageNumber, pageSize, cancellationToken);

        var responses = await _responseFactory.BuildAsync(items, access, cancellationToken);
        return PagedResult<FarmActivityResponse>.Create(responses, total, pageNumber, pageSize);
    }

    public async Task<FarmActivityDetailResponse> GetAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var activity = await _farmActivityRepository.GetDetailAsync(farmId, activityId, cancellationToken);
        if (activity == null || !access.CanSee(activity))
            throw new EntityNotFoundException("Actividad", activityId);

        return await _responseFactory.BuildDetailAsync(activity, access, cancellationToken);
    }

    public async Task<FarmActivityResponse> CreateAsync(Guid farmId, FarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        access.Farm.EnsureNotArchived();

        var date = request.Date!.Value;
        await EnsureLotAsync(farmId, request.LotId, cancellationToken);
        var campaignId = await ResolveCampaignAsync(farmId, request.CampaignId, date, cancellationToken);

        var activity = new FarmActivity(
            farmId,
            campaignId,
            request.LotId,
            request.Type!.Value,
            request.Title,
            request.Notes,
            date,
            request.Status,
            access.Professional?.Id,
            request.HectaresWorked);

        await ApplyOrderDataAsync(activity, request, access, cancellationToken);
        EnsureCanCreate(activity, access);

        await _farmActivityRepository.AddAsync(activity, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await BuildResponseAsync(activity, access, cancellationToken);
    }

    public async Task<FarmActivityResponse> UpdateAsync(Guid farmId, Guid activityId, FarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var (access, activity) = await GetForEditAsync(farmId, activityId, firebaseUid, cancellationToken);
        if (!access.CanEdit(activity))
            throw new UnauthorizedAccessException("Solo el productor o quien la registró pueden corregirla.");

        var date = request.Date!.Value;
        await EnsureLotAsync(farmId, request.LotId, cancellationToken);
        var campaignId = await ResolveCampaignAsync(farmId, request.CampaignId, date, cancellationToken);

        // Primero se abre la tarea al equipo, por si además deja de ser tarea.
        if (request.Visibility == FarmActivityVisibility.General)
            activity.SetVisibility(FarmActivityVisibility.General);

        activity.UpdateDetails(campaignId, request.LotId, request.Type!.Value, request.Title, request.Notes, date, request.HectaresWorked);
        await ApplyOrderDataAsync(activity, request, access, cancellationToken);
        EnsureCanCreate(activity, access);

        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildResponseAsync(activity, access, cancellationToken);
    }

    public async Task<FarmActivityResponse> UpdateStatusAsync(Guid farmId, Guid activityId, UpdateFarmActivityStatusRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var (access, activity) = await GetForStatusChangeAsync(farmId, activityId, firebaseUid, cancellationToken);

        activity.ChangeStatus(request.Status!.Value, request.HectaresWorked, StatusActor.Team(access.Professional?.Id));
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await BuildResponseAsync(activity, access, cancellationToken);
    }

    public async Task<FarmActivityResponse> ExecuteAsync(Guid farmId, Guid activityId, ExecuteFarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var (access, activity) = await GetForStatusChangeAsync(farmId, activityId, firebaseUid, cancellationToken);

        activity.RecordExecution(
            request.ExecutedOn!.Value,
            request.ExecutedHectares,
            request.Note,
            ToAppliedDoses(request.AppliedInputs),
            StatusActor.Team(access.Professional?.Id));
        await ApplyHarvestProductionAsync(activity, request, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await BuildResponseAsync(activity, access, cancellationToken);
    }

    /// <summary>
    /// La producción de una orden de cosecha, atada al cultivo del lote que se cosechó. Sin kg, la orden queda sin
    /// producción (también si la tenía de antes).
    /// </summary>
    private async Task ApplyHarvestProductionAsync(FarmActivity activity, ExecuteFarmActivityRequest request, CancellationToken cancellationToken)
    {
        if (!request.HarvestedKg.HasValue)
        {
            activity.ClearHarvestProduction();
            return;
        }

        var lot = activity.LotId.HasValue
            ? await _lotRepository.GetByIdAsync(activity.FarmId, activity.LotId.Value, cancellationToken)
            : null;
        var crop = lot != null && activity.CampaignId.HasValue
            ? HarvestYield.HarvestedCrop(lot.CropsIn(activity.CampaignId.Value), activity.ExecutedOn ?? activity.Date, request.HarvestLotCropId)
            : null;

        if (activity.Type == FarmActivityType.Harvest && lot != null && activity.CampaignId.HasValue && crop == null)
            throw new DomainValidationException(nameof(request.HarvestLotCropId), "Elegí un cultivo del lote en esta campaña.");

        activity.RecordHarvestProduction(crop?.Id ?? Guid.Empty, request.HarvestedKg.Value, request.MoisturePercent);
    }

    public async Task<FarmActivityResponse> DuplicateAsync(Guid farmId, Guid activityId, DuplicateFarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var source = await _farmActivityRepository.GetVisibleForChangeAsync(farmId, activityId, access, cancellationToken);

        if (source.IsTask)
            throw new DomainException("Las tareas del equipo no se duplican para otro lote.");

        if (!access.CanCreateWorkOrders)
            throw new UnauthorizedAccessException("Solo el productor o el agrónomo del equipo crean órdenes.");

        await EnsureLotAsync(farmId, request.LotId, cancellationToken);

        var copy = new FarmActivity(
            farmId,
            source.CampaignId,
            request.LotId,
            source.Type,
            source.Title,
            source.Notes,
            source.Date,
            FarmActivityStatus.Planned,
            access.Professional?.Id);
        copy.Assign(source.AssigneeMemberId, source.AssigneeName);
        copy.Schedule(request.PlannedDate ?? source.PlannedDate);
        copy.SetInputs(source.Inputs.Select(i => new FarmInputPlan(i.ProductName, i.Type, i.Dose, i.DoseUnit)).ToList());

        await _farmActivityRepository.AddAsync(copy, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await BuildResponseAsync(copy, access, cancellationToken);
    }

    public async Task DeleteAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var (access, activity) = await GetForEditAsync(farmId, activityId, firebaseUid, cancellationToken);
        if (!access.CanEdit(activity))
            throw new UnauthorizedAccessException("Solo el productor o quien registró la actividad pueden borrarla.");

        _farmActivityRepository.Remove(activity);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Responsable, fecha planificada, visibilidad e insumos. El responsable del equipo tiene que estar activo en el campo;
    /// la tarea privada de un profesional solo se la puede asignar a sí mismo.
    /// </summary>
    private async Task ApplyOrderDataAsync(FarmActivity activity, FarmActivityRequest request, FarmAccess access, CancellationToken cancellationToken)
    {
        if (request.AssigneeMemberId.HasValue)
        {
            var member = await _farmMemberRepository.GetByIdAsync(request.AssigneeMemberId.Value, cancellationToken);
            var unchanged = activity.AssigneeMemberId == request.AssigneeMemberId;
            if (member == null || member.FarmId != activity.FarmId || (!member.IsActive && !unchanged))
                throw new DomainValidationException(nameof(request.AssigneeMemberId), "El responsable tiene que ser alguien del equipo del campo.");
        }

        activity.Assign(request.AssigneeMemberId, request.AssigneeName);
        activity.Schedule(request.PlannedDate);
        activity.SetInputs(request.Inputs
            .Select(i => new FarmInputPlan(i.ProductName, i.Type!.Value, i.Dose!.Value, i.DoseUnit!.Value))
            .ToList());
        activity.SetVisibility(request.Visibility);

        if (activity.IsPrivate && activity.AuthorProfessionalId.HasValue && activity.AssigneeMemberId.HasValue
            && activity.AssigneeMemberId != access.Membership?.Id)
            throw new DomainValidationException(nameof(request.AssigneeMemberId), "Una tarea privada tuya no se le asigna a otro del equipo.");
    }

    /// <summary>Las órdenes agronómicas (y las que arrancan Pendientes) solo las crean el dueño y el agrónomo.</summary>
    private static void EnsureCanCreate(FarmActivity activity, FarmAccess access)
    {
        var isOrder = activity.IsWorkOrder || (!activity.IsTask && activity.Status == FarmActivityStatus.Planned);
        if (isOrder && !access.CanCreateWorkOrders)
            throw new UnauthorizedAccessException("Solo el productor o el agrónomo del equipo crean órdenes de trabajo.");
    }

    private async Task<(FarmAccess Access, FarmActivity Activity)> GetForEditAsync(
        Guid farmId,
        Guid activityId,
        string firebaseUid,
        CancellationToken cancellationToken)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var activity = await _farmActivityRepository.GetVisibleForChangeAsync(farmId, activityId, access, cancellationToken);
        return (access, activity);
    }

    private async Task<(FarmAccess Access, FarmActivity Activity)> GetForStatusChangeAsync(
        Guid farmId,
        Guid activityId,
        string firebaseUid,
        CancellationToken cancellationToken)
    {
        var (access, activity) = await GetForEditAsync(farmId, activityId, firebaseUid, cancellationToken);
        if (!access.CanChangeStatus(activity))
            throw new UnauthorizedAccessException("Solo el productor, quien la registró o su responsable pueden cambiar el estado.");

        return (access, activity);
    }

    private async Task<FarmActivityResponse> BuildResponseAsync(FarmActivity activity, FarmAccess access, CancellationToken cancellationToken) =>
        (await _responseFactory.BuildAsync(new[] { activity }, access, cancellationToken)).Single();

    private async Task EnsureLotAsync(Guid farmId, Guid? lotId, CancellationToken cancellationToken)
    {
        if (lotId.HasValue && await _lotRepository.GetByIdAsync(farmId, lotId.Value, cancellationToken) == null)
            throw new EntityNotFoundException("Lote", lotId.Value);
    }

    internal static IReadOnlyDictionary<Guid, decimal> ToAppliedDoses(IEnumerable<AppliedInputRequest>? applied)
    {
        var doses = new Dictionary<Guid, decimal>();
        foreach (var input in applied ?? Enumerable.Empty<AppliedInputRequest>())
        {
            if (!doses.TryAdd(input.InputId!.Value, input.AppliedDose!.Value))
                throw new DomainValidationException(nameof(ExecuteFarmActivityRequest.AppliedInputs), "Cada insumo va una sola vez.");
        }

        return doses;
    }

    /// <summary>La campaña pedida (tiene que ser del campo) o, si no vino, la que contiene la fecha.</summary>
    private async Task<Guid?> ResolveCampaignAsync(Guid farmId, Guid? campaignId, DateOnly date, CancellationToken cancellationToken)
    {
        if (campaignId.HasValue)
        {
            var campaign = await _campaignRepository.GetByIdAsync(farmId, campaignId.Value, cancellationToken)
                ?? throw new EntityNotFoundException("Campaña", campaignId.Value);
            return campaign.Id;
        }

        var campaigns = await _campaignRepository.GetByFarmAsync(farmId, cancellationToken);
        return campaigns.FirstOrDefault(c => c.Contains(date))?.Id;
    }
}
