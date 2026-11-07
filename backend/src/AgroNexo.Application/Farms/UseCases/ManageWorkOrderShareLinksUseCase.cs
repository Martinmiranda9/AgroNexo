using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// Link de solo lectura de una orden para el contratista, que no tiene cuenta. Lo genera el productor dueño o quien
/// registró la orden; con él, el contratista ve la orden (lote, insumos, dosis) y marca "Empecé" o "Terminé". El link
/// deja de servir a los 30 días, cuando la orden se finaliza, cuando se genera otro o si el campo se archiva. Un link que
/// no sirve responde 404, sin decir por qué.
/// </summary>
public class ManageWorkOrderShareLinksUseCase : IManageWorkOrderShareLinksUseCase
{
    public const string PublicPathPrefix = "/o/";

    private readonly IFarmAccessService _farmAccessService;
    private readonly IFarmActivityRepository _farmActivityRepository;
    private readonly IWorkOrderShareTokenRepository _shareTokenRepository;
    private readonly IFarmRepository _farmRepository;
    private readonly ILotRepository _lotRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageWorkOrderShareLinksUseCase(
        IFarmAccessService farmAccessService,
        IFarmActivityRepository farmActivityRepository,
        IWorkOrderShareTokenRepository shareTokenRepository,
        IFarmRepository farmRepository,
        ILotRepository lotRepository,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _farmAccessService = farmAccessService;
        _farmActivityRepository = farmActivityRepository;
        _shareTokenRepository = shareTokenRepository;
        _farmRepository = farmRepository;
        _lotRepository = lotRepository;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    public async Task<WorkOrderShareLinkResponse> CreateAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var order = await _farmActivityRepository.GetVisibleForChangeAsync(farmId, activityId, access, cancellationToken);

        if (!access.CanEdit(order))
            throw new UnauthorizedAccessException("Solo el productor o quien registró la orden pueden mandarla.");

        var now = _clock.GetUtcNow().UtcDateTime;
        foreach (var previous in await _shareTokenRepository.GetUnrevokedByActivityAsync(order.Id, cancellationToken))
            previous.Revoke(now);

        var (link, token) = WorkOrderShareToken.Issue(order, now, access.Professional?.Id);
        await _shareTokenRepository.AddAsync(link, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new WorkOrderShareLinkResponse { Token = token, Path = PublicPathPrefix + token, ExpiresAt = link.ExpiresAt };
    }

    public async Task<PublicWorkOrderResponse> GetAsync(string token, CancellationToken cancellationToken = default)
    {
        var (link, order, farm) = await ResolveAsync(token, cancellationToken);
        return await BuildAsync(link, order, farm, cancellationToken);
    }

    public async Task<PublicWorkOrderResponse> ReportProgressAsync(string token, PublicWorkOrderProgressRequest request, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var (link, order, farm) = await ResolveAsync(token, cancellationToken);
        var status = request.Status!.Value;

        switch (status)
        {
            case FarmActivityStatus.Completed:
                order.RecordExecution(
                    request.ExecutedOn ?? FarmCalendar.Today(_clock),
                    request.Hectares,
                    request.Note,
                    ManageFarmActivitiesUseCase.ToAppliedDoses(request.AppliedInputs),
                    StatusActor.ShareLink());
                break;
            case FarmActivityStatus.Started or FarmActivityStatus.InProgress:
                order.ChangeStatus(status, request.Hectares, StatusActor.ShareLink());
                break;
            default:
                throw new DomainValidationException(nameof(request.Status), "Desde el link se puede marcar que empezaste o que terminaste.");
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildAsync(link, order, farm, cancellationToken);
    }

    private async Task<(WorkOrderShareToken Link, FarmActivity Order, Farm Farm)> ResolveAsync(string token, CancellationToken cancellationToken)
    {
        var link = string.IsNullOrWhiteSpace(token)
            ? null
            : await _shareTokenRepository.GetByHashAsync(WorkOrderShareToken.Hash(token.Trim()), cancellationToken);
        if (link == null || !link.IsUsableAt(_clock.GetUtcNow().UtcDateTime))
            throw NotFound();

        var order = await _farmActivityRepository.GetForShareLinkAsync(link.ActivityId, cancellationToken);
        if (order == null || !order.IsOpen || order.IsTask)
            throw NotFound();

        var farm = await _farmRepository.GetByIdAcrossTenantsAsync(link.FarmId, cancellationToken);
        if (farm == null || farm.IsArchived)
            throw NotFound();

        return (link, order, farm);
    }

    private async Task<PublicWorkOrderResponse> BuildAsync(WorkOrderShareToken link, FarmActivity order, Farm farm, CancellationToken cancellationToken)
    {
        var lot = order.LotId.HasValue ? await _lotRepository.GetByIdAsync(farm.Id, order.LotId.Value, cancellationToken) : null;

        return new PublicWorkOrderResponse
        {
            FarmName = farm.Name,
            Locality = farm.Locality,
            Type = order.Type,
            Title = order.Title,
            Notes = order.Notes,
            Status = order.Status,
            Date = order.Date,
            PlannedDate = order.PlannedDate,
            AssigneeName = order.AssigneeName,
            LotName = lot?.Name,
            LotHectares = lot?.Hectares,
            LotBoundaryCoordinates = GeometryHelper.ToCoordinateDtos(lot?.Boundary),
            Inputs = FarmActivityResponseFactory.BuildInputs(order, lot?.Hectares),
            HectaresWorked = order.HectaresWorked,
            ExpiresAt = link.ExpiresAt
        };
    }

    private static EntityNotFoundException NotFound() => new("Orden", "link");
}
