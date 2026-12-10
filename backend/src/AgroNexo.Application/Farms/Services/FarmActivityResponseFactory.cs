using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Farms.Services;

public class FarmActivityResponseFactory : IFarmActivityResponseFactory
{
    private const string ShareLinkActorName = "Contratista (link)";

    private readonly ILotRepository _lotRepository;
    private readonly IProducerRepository _producerRepository;
    private readonly IProfessionalRepository _professionalRepository;
    private readonly IFarmMemberRepository _farmMemberRepository;

    public FarmActivityResponseFactory(
        ILotRepository lotRepository,
        IProducerRepository producerRepository,
        IProfessionalRepository professionalRepository,
        IFarmMemberRepository farmMemberRepository)
    {
        _lotRepository = lotRepository;
        _producerRepository = producerRepository;
        _professionalRepository = professionalRepository;
        _farmMemberRepository = farmMemberRepository;
    }

    public async Task<List<FarmActivityResponse>> BuildAsync(
        IReadOnlyCollection<FarmActivity> activities,
        FarmAccess access,
        CancellationToken cancellationToken = default)
    {
        if (activities.Count == 0)
            return new List<FarmActivityResponse>();

        var people = await LoadPeopleAsync(activities, Array.Empty<Guid>(), access, cancellationToken);
        var lots = await LoadLotsAsync(activities, cancellationToken);

        return activities.Select(a => Fill(new FarmActivityResponse(), a, access, people, lots)).ToList();
    }

    public async Task<FarmActivityDetailResponse> BuildDetailAsync(
        FarmActivity activity,
        FarmAccess access,
        CancellationToken cancellationToken = default)
    {
        var activities = new[] { activity };
        var changers = activity.StatusChanges
            .Where(c => c.ChangedByProfessionalId.HasValue)
            .Select(c => c.ChangedByProfessionalId!.Value)
            .ToList();
        var people = await LoadPeopleAsync(activities, changers, access, cancellationToken);
        var lots = await LoadLotsAsync(activities, cancellationToken);
        var lot = activity.LotId.HasValue ? await _lotRepository.GetByIdAsync(access.Farm.Id, activity.LotId.Value, cancellationToken) : null;

        var detail = Fill(new FarmActivityDetailResponse(), activity, access, people, lots);
        detail.LotBoundaryCoordinates = GeometryHelper.ToCoordinateDtos(lot?.Boundary);
        detail.CanShare = detail.CanEdit && !activity.IsTask && activity.IsOpen && !access.Farm.IsArchived;
        detail.StatusHistory = activity.StatusChanges
            .OrderBy(c => c.CreatedAt)
            .Select(c => new FarmActivityStatusChangeResponse
            {
                FromStatus = c.FromStatus,
                ToStatus = c.ToStatus,
                ChangedAt = c.CreatedAt,
                ViaShareLink = c.ViaShareLink,
                ChangedBy = c.ViaShareLink ? ShareLinkActorName : people.ProfessionalName(c.ChangedByProfessionalId)
            })
            .ToList();
        return detail;
    }

    /// <summary>Insumos con el total para las hectáreas del lote y lo aplicado sobre las hectáreas ejecutadas.</summary>
    public static List<FarmActivityInputResponse> BuildInputs(FarmActivity activity, decimal? lotHectares)
    {
        var appliedHectares = activity.ExecutedHectares ?? lotHectares;

        return activity.Inputs.Select(i =>
        {
            var (total, unit) = FarmActivityInput.Total(i.Dose, i.DoseUnit, lotHectares ?? 0m);
            decimal? appliedTotal = i.AppliedDose.HasValue && appliedHectares.HasValue
                ? FarmActivityInput.Total(i.AppliedDose.Value, i.DoseUnit, appliedHectares.Value).Amount
                : null;

            return new FarmActivityInputResponse
            {
                Id = i.Id,
                ProductName = i.ProductName,
                Type = i.Type,
                Dose = i.Dose,
                DoseUnit = i.DoseUnit,
                TotalAmount = lotHectares.HasValue ? total : null,
                TotalUnit = unit,
                AppliedDose = i.AppliedDose,
                AppliedTotalAmount = appliedTotal,
                Deviation = i.Deviation,
                DeviatesFromRecommended = i.DeviatesFromRecommended
            };
        }).ToList();
    }

    private static T Fill<T>(T response, FarmActivity a, FarmAccess access, People people, IReadOnlyDictionary<Guid, LotHeader> lots)
        where T : FarmActivityResponse
    {
        var lot = a.LotId.HasValue && lots.TryGetValue(a.LotId.Value, out var header) ? header : null;
        var archived = access.Farm.IsArchived;

        response.Id = a.Id;
        response.Date = a.Date;
        response.Type = a.Type;
        response.Title = a.Title;
        response.Notes = a.Notes;
        response.Status = a.Status;
        response.CompletedAt = a.CompletedAt;
        response.HectaresWorked = a.HectaresWorked;
        response.CreatedAt = a.CreatedAt;
        response.CampaignId = a.CampaignId;
        response.Lot = lot == null ? null : new FarmActivityLotResponse { Id = a.LotId!.Value, Name = lot.Name, Hectares = lot.Hectares };
        response.Author = a.AuthorProfessionalId == null
            ? new FarmActivityAuthorResponse { Name = people.OwnerName }
            : new FarmActivityAuthorResponse
            {
                Name = people.ProfessionalName(a.AuthorProfessionalId),
                Role = people.RoleOf(a.AuthorProfessionalId)
            };
        response.IsWorkOrder = a.IsWorkOrder;
        response.PlannedDate = a.PlannedDate;
        response.Assignee = BuildAssignee(a, people);
        response.Visibility = a.Visibility;
        response.Inputs = BuildInputs(a, lot?.Hectares);
        response.Execution = a.ExecutedOn.HasValue ? BuildExecution(a, lot?.Hectares) : null;
        // Un campo archivado es de solo lectura para todos.
        response.CanEdit = !archived && access.CanEdit(a);
        response.CanChangeStatus = !archived && access.CanChangeStatus(a);
        return response;
    }

    private static FarmActivityAssigneeResponse? BuildAssignee(FarmActivity a, People people)
    {
        if (a.AssigneeName != null)
            return new FarmActivityAssigneeResponse { Name = a.AssigneeName, IsExternal = true };

        if (!a.AssigneeMemberId.HasValue)
            return null;

        var professionalId = people.Members.GetValueOrDefault(a.AssigneeMemberId.Value)?.ProfessionalId;
        return new FarmActivityAssigneeResponse
        {
            MemberId = a.AssigneeMemberId,
            Name = people.ProfessionalName(professionalId),
            Role = people.RoleOf(professionalId)
        };
    }

    private static FarmActivityExecutionResponse BuildExecution(FarmActivity a, decimal? lotHectares)
    {
        decimal? deviation = a.ExecutedHectares.HasValue && lotHectares is > 0
            ? Math.Round((a.ExecutedHectares.Value - lotHectares.Value) / lotHectares.Value, 4)
            : null;

        return new FarmActivityExecutionResponse
        {
            ExecutedOn = a.ExecutedOn!.Value,
            ExecutedHectares = a.ExecutedHectares,
            Note = a.ExecutionNote,
            HectaresDeviation = deviation,
            HectaresDeviateFromPlanned = deviation.HasValue && Math.Abs(deviation.Value) >= FarmActivityInput.DeviationThreshold,
            HarvestLotCropId = a.HarvestLotCropId,
            HarvestedKg = a.HarvestedKg,
            MoisturePercent = a.HarvestMoisturePercent,
            YieldKgPerHa = a.HarvestedKg.HasValue && (a.ExecutedHectares ?? lotHectares) is > 0
                ? HarvestYield.KgPerHectare(a.HarvestedKg.Value, (a.ExecutedHectares ?? lotHectares)!.Value)
                : null
        };
    }

    private async Task<IReadOnlyDictionary<Guid, LotHeader>> LoadLotsAsync(IReadOnlyCollection<FarmActivity> activities, CancellationToken cancellationToken)
    {
        var lotIds = activities.Where(a => a.LotId.HasValue).Select(a => a.LotId!.Value).Distinct().ToList();
        return await _lotRepository.GetHeadersAsync(lotIds, cancellationToken);
    }

    /// <summary>
    /// El productor dueño, los autores, los responsables y quienes cambiaron estados. Pueden haber dejado el equipo: se
    /// buscan por id aunque sean de otro tenant, todos en una sola query.
    /// </summary>
    private async Task<People> LoadPeopleAsync(
        IReadOnlyCollection<FarmActivity> activities,
        IReadOnlyCollection<Guid> extraProfessionalIds,
        FarmAccess access,
        CancellationToken cancellationToken)
    {
        var owner = access.Owner ?? await _producerRepository.GetByIdAsync(access.Farm.ProducerId, cancellationToken);
        var ownerName = owner != null ? $"{owner.FirstName} {owner.LastName}".Trim() : "Productor";

        var memberIds = activities.Where(a => a.AssigneeMemberId.HasValue).Select(a => a.AssigneeMemberId!.Value).Distinct().ToList();
        var members = (await _farmMemberRepository.GetByIdsAsync(memberIds, cancellationToken)).ToDictionary(m => m.Id);

        var professionalIds = activities
            .Where(a => a.AuthorProfessionalId.HasValue)
            .Select(a => a.AuthorProfessionalId!.Value)
            .Concat(members.Values.Select(m => m.ProfessionalId))
            .Concat(extraProfessionalIds)
            .Distinct()
            .ToList();
        var professionals = await _professionalRepository.GetByIdsAcrossTenantsAsync(professionalIds, cancellationToken);

        return new People(ownerName, members, professionals);
    }

    private sealed record People(
        string OwnerName,
        IReadOnlyDictionary<Guid, FarmMember> Members,
        IReadOnlyDictionary<Guid, Professional> Professionals)
    {
        /// <summary>Nombre del profesional; sin profesional, el productor dueño.</summary>
        public string ProfessionalName(Guid? professionalId)
        {
            if (!professionalId.HasValue)
                return OwnerName;

            var professional = Find(professionalId);
            return professional != null ? $"{professional.FirstName} {professional.LastName}".Trim() : "Profesional";
        }

        public ProfessionalRole? RoleOf(Guid? professionalId) => Find(professionalId)?.Role;

        private Professional? Find(Guid? professionalId) =>
            professionalId.HasValue ? Professionals.GetValueOrDefault(professionalId.Value) : null;
    }
}
