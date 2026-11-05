using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Domain.ValueObjects;
using NetTopologySuite.Geometries;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// Lotes del campo y sus cultivos por campaña. Los ve todo el equipo. Los crean y corrigen (nombre, hectáreas declaradas
/// y ubicación en el mapa, también de a varios al importar) el productor dueño o el ingeniero agrónomo del equipo; la
/// baja, los cultivos, dividir y unificar son solo del productor. Las hectáreas son las que se declaran: no se comparan
/// con las del campo ni con el dibujo.
/// </summary>
public class ManageLotsUseCase : IManageLotsUseCase
{
    private const string CannotEditLotsMessage =
        "Solo el productor o el ingeniero agrónomo del equipo pueden crear o corregir lotes.";

    private const string OnlyOwnerReshapesMessage = "Solo el productor puede dividir o unificar lotes.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ILotRepository _lotRepository;
    private readonly ICampaignRepository _campaignRepository;
    private readonly ILotAuthorDirectory _lotAuthorDirectory;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageLotsUseCase(
        IFarmAccessService farmAccessService,
        ILotRepository lotRepository,
        ICampaignRepository campaignRepository,
        ILotAuthorDirectory lotAuthorDirectory,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _farmAccessService = farmAccessService;
        _lotRepository = lotRepository;
        _campaignRepository = campaignRepository;
        _lotAuthorDirectory = lotAuthorDirectory;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    public async Task<IReadOnlyList<LotResponse>> ListAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var lots = await _lotRepository.GetByFarmAsync(farmId, cancellationToken);
        return await ToResponsesAsync(lots, access, cancellationToken);
    }

    public async Task<LotResponse> CreateAsync(Guid farmId, LotRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);

        await EnsureNameAvailableAsync(farmId, request.Name, null, cancellationToken);

        var lot = new Lot(farmId, request.Name, request.Hectares!.Value, BoundaryOf(request), access.Professional?.Id);

        await _lotRepository.AddAsync(lot, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(lot, access, cancellationToken);
    }

    public async Task<IReadOnlyList<LotResponse>> ImportAsync(Guid farmId, ImportLotsRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        await EnsureNamesAvailableAsync(farmId, request.Lots.Select(l => l.Name), Array.Empty<Guid>(), cancellationToken);

        var professionalId = access.Professional?.Id;
        var lots = request.Lots
            .Select(l => new Lot(farmId, l.Name, l.Hectares!.Value, BoundaryOf(l), professionalId))
            .ToList();

        await _lotRepository.AddRangeAsync(lots, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponsesAsync(lots, access, cancellationToken);
    }

    public async Task<IReadOnlyList<LotResponse>> SplitAsync(Guid farmId, Guid lotId, SplitLotRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetReshapeAccessAsync(farmId, firebaseUid, cancellationToken);

        var lot = await GetLotAsync(farmId, lotId, cancellationToken);

        // Una parte puede quedarse con el nombre del lote que se divide: ese lote deja de estar activo.
        await EnsureNamesAvailableAsync(farmId, request.Parts.Select(p => p.Name), new[] { lot.Id }, cancellationToken);

        var parts = lot.Split(request.Parts
            .Select(p => new LotOutline(p.Name, p.Hectares!.Value, BoundaryOf(p)))
            .ToList());

        await _lotRepository.AddRangeAsync(parts, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponsesAsync(parts, access, cancellationToken);
    }

    public async Task<LotResponse> MergeAsync(Guid farmId, MergeLotsRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetReshapeAccessAsync(farmId, firebaseUid, cancellationToken);

        var lotIds = request.LotIds.Distinct().ToList();
        var lots = await _lotRepository.GetByIdsAsync(farmId, lotIds, cancellationToken);
        EntityLookup.EnsureAllFound(lotIds, lots, l => l.Id, "Lote");

        // El lote unificado puede quedarse con el nombre de uno de los que reemplaza.
        await EnsureNamesAvailableAsync(farmId, new[] { request.Name }, lotIds, cancellationToken);

        var merged = Lot.Merge(lotIds.Select(id => lots.First(l => l.Id == id)).ToList(), request.Name, request.Hectares!.Value);

        await _lotRepository.AddAsync(merged, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(merged, access, cancellationToken);
    }

    public async Task<LotResponse> UpdateAsync(Guid farmId, Guid lotId, LotRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);

        var lot = await GetLotAsync(farmId, lotId, cancellationToken);

        await EnsureNameAvailableAsync(farmId, request.Name, lotId, cancellationToken);

        lot.Update(request.Name, request.Hectares!.Value, BoundaryOf(request), access.Professional?.Id);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(lot, access, cancellationToken);
    }

    public async Task DeleteAsync(Guid farmId, Guid lotId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await GetOwnerEditAccessAsync(farmId, firebaseUid, cancellationToken);

        var lot = await GetLotAsync(farmId, lotId, cancellationToken);

        lot.Deactivate();
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<LotResponse> AddCropAsync(Guid farmId, Guid lotId, LotCropRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetOwnerEditAccessAsync(farmId, firebaseUid, cancellationToken);

        var lot = await GetLotAsync(farmId, lotId, cancellationToken);

        var campaign = await _campaignRepository.GetByIdAsync(farmId, request.CampaignId!.Value, cancellationToken)
            ?? throw new EntityNotFoundException("Campaña", request.CampaignId.Value);

        var lotCrop = lot.AddCrop(campaign.Id, request.Crop!.Value, request.SowingDate, request.ExpectedHarvestDate);
        await _lotRepository.AddCropAsync(lotCrop, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(lot, access, cancellationToken);
    }

    public async Task RemoveCropAsync(Guid farmId, Guid lotId, Guid lotCropId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await GetOwnerEditAccessAsync(farmId, firebaseUid, cancellationToken);

        var lot = await GetLotAsync(farmId, lotId, cancellationToken);

        _lotRepository.RemoveCrop(lot.RemoveCrop(lotCropId));
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Dueño o miembro activo (si no, 404); entre los miembros, solo el agrónomo (si no, 403). El campo no puede estar
    /// archivado.
    /// </summary>
    private Task<FarmAccess> GetEditorAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken) =>
        _farmAccessService.GetEditAccessAsync(farmId, firebaseUid, a => a.CanEditLots, CannotEditLotsMessage, cancellationToken);

    /// <summary>
    /// Dividir y unificar lotes: solo el productor dueño. Sin acceso al campo, 404; un profesional del equipo, 403. El
    /// campo no puede estar archivado.
    /// </summary>
    private Task<FarmAccess> GetReshapeAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken) =>
        _farmAccessService.GetEditAccessAsync(farmId, firebaseUid, a => a.IsOwner, OnlyOwnerReshapesMessage, cancellationToken);

    /// <summary>Baja del lote y sus cultivos: solo el productor dueño (si no, 404), con el campo sin archivar.</summary>
    private async Task<FarmAccess> GetOwnerEditAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken)
    {
        var access = await _farmAccessService.GetOwnerAccessAsync(farmId, firebaseUid, cancellationToken);
        access.Farm.EnsureNotArchived();
        return access;
    }

    private async Task<Lot> GetLotAsync(Guid farmId, Guid lotId, CancellationToken cancellationToken) =>
        await _lotRepository.GetByIdAsync(farmId, lotId, cancellationToken)
            ?? throw new EntityNotFoundException("Lote", lotId);

    private async Task EnsureNameAvailableAsync(Guid farmId, string name, Guid? excludeId, CancellationToken cancellationToken)
    {
        if (await _lotRepository.NameExistsAsync(farmId, name, excludeId, cancellationToken))
            throw new DuplicateFarmRecordException($"Ya hay un lote llamado {name.Trim()} en este campo.");
    }

    /// <summary>
    /// Los nombres nuevos no se repiten entre sí ni con los lotes activos del campo (salvo los que se reemplazan).
    /// </summary>
    private async Task EnsureNamesAvailableAsync(
        Guid farmId,
        IEnumerable<string> names,
        IReadOnlyCollection<Guid> replacedLotIds,
        CancellationToken cancellationToken)
    {
        var taken = (await _lotRepository.GetNamesByFarmAsync(farmId, replacedLotIds, cancellationToken))
            .Select(n => n.Trim())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var name in names.Select(n => n.Trim()))
        {
            if (taken.Contains(name))
                throw new DuplicateFarmRecordException($"Ya hay un lote llamado {name} en este campo.");

            if (!seen.Add(name))
                throw new DuplicateFarmRecordException($"Hay dos lotes llamados {name}.");
        }
    }

    /// <summary>La ubicación dibujada, si vino; el borde no puede cruzarse consigo mismo (lo valida el lote).</summary>
    private static Polygon? BoundaryOf(LotRequest request) =>
        request.HasBoundary ? GeometryHelper.CreatePolygon(request.BoundaryCoordinates) : null;

    private async Task<LotResponse> ToResponseAsync(Lot lot, FarmAccess access, CancellationToken cancellationToken)
    {
        var authors = await _lotAuthorDirectory.LoadAsync(new[] { lot }, access, cancellationToken);
        return FarmPlanningMapper.ToResponse(lot, FarmCalendar.Today(_clock), authors);
    }

    private async Task<IReadOnlyList<LotResponse>> ToResponsesAsync(IReadOnlyList<Lot> lots, FarmAccess access, CancellationToken cancellationToken)
    {
        var authors = await _lotAuthorDirectory.LoadAsync(lots, access, cancellationToken);
        var today = FarmCalendar.Today(_clock);
        return lots.Select(l => FarmPlanningMapper.ToResponse(l, today, authors)).ToList();
    }
}
