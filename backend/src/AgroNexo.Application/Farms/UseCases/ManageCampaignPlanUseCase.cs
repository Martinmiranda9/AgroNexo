using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// Plan de la campaña por lote: qué se siembra en cada lote (de primera y de segunda), con qué variedad y densidad,
/// sobre cuántas hectáreas y para cuándo, y cuánto se sembró contra eso. Lo ve todo el equipo; lo cargan y corrigen el
/// productor dueño y el ingeniero agrónomo. Cambiar el cultivo de un lote ya sembrado (o sacarlo) es solo del
/// productor. Las hectáreas planificadas pueden superar las del lote: solo se avisa.
/// </summary>
public class ManageCampaignPlanUseCase : IManageCampaignPlanUseCase
{
    private const string CannotEditPlanMessage =
        "Solo el productor o el ingeniero agrónomo del equipo pueden cargar el plan de la campaña.";

    private const string OnlyOwnerChangesSownCropMessage =
        "Solo el productor puede cambiar el cultivo de un lote que ya se sembró.";

    private const string OnlyOwnerRemovesSownCropMessage =
        "Solo el productor puede sacar del plan un cultivo que ya se sembró.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ICampaignRepository _campaignRepository;
    private readonly ILotRepository _lotRepository;
    private readonly IFarmActivityRepository _farmActivityRepository;
    private readonly IUnitOfWork _unitOfWork;

    public ManageCampaignPlanUseCase(
        IFarmAccessService farmAccessService,
        ICampaignRepository campaignRepository,
        ILotRepository lotRepository,
        IFarmActivityRepository farmActivityRepository,
        IUnitOfWork unitOfWork)
    {
        _farmAccessService = farmAccessService;
        _campaignRepository = campaignRepository;
        _lotRepository = lotRepository;
        _farmActivityRepository = farmActivityRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<CampaignPlanResponse> GetAsync(Guid farmId, Guid campaignId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var (access, campaign, lots, sown) = await LoadPlanAsync(farmId, campaignId, firebaseUid, cancellationToken);
        var editable = !access.Farm.IsArchived;

        var entries = lots.SelectMany(l => l.CropsIn(campaign.Id).Select(c => (Lot: l, Crop: c))).ToList();

        return new CampaignPlanResponse
        {
            CampaignId = campaign.Id,
            CampaignName = campaign.Name,
            CanEdit = editable && access.CanEditCampaignPlan,
            CanChangeSownCrops = editable && access.IsOwner,
            Lots = lots.Select(l => new CampaignPlanLotResponse
            {
                LotId = l.Id,
                LotName = l.Name,
                LotHectares = l.Hectares,
                Entries = l.CropsIn(campaign.Id).OrderBy(c => c.Sequence).Select(c => ToResponse(l, c, sown)).ToList()
            }).ToList(),
            CropTotals = entries
                .GroupBy(e => e.Crop.Crop)
                .Select(g => new CampaignPlanCropTotalResponse
                {
                    Crop = g.Key,
                    PlannedHectares = g.Sum(e => e.Crop.PlannedHectares),
                    LotCount = g.Select(e => e.Lot.Id).Distinct().Count()
                })
                .OrderByDescending(t => t.PlannedHectares)
                .ToList(),
            Varieties = lots
                .SelectMany(l => l.Crops)
                .Where(c => c.Variety != null)
                .GroupBy(c => c.Crop)
                .Select(g => new CropVarietiesResponse
                {
                    Crop = g.Key,
                    Varieties = g.Select(c => c.Variety!)
                        .DistinctBy(v => v, StringComparer.OrdinalIgnoreCase)
                        .Order(StringComparer.OrdinalIgnoreCase)
                        .ToList()
                })
                .OrderBy(v => v.Crop)
                .ToList()
        };
    }

    public async Task<CampaignPlanProgressResponse> GetProgressAsync(Guid farmId, Guid campaignId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var (_, campaign, lots, sown) = await LoadPlanAsync(farmId, campaignId, firebaseUid, cancellationToken);

        var entries = lots
            .SelectMany(l => l.CropsIn(campaign.Id).OrderBy(c => c.Sequence).Select(c => (Lot: l, Crop: c, Sown: sown[c.Id])))
            .ToList();
        var planned = entries.Sum(e => e.Crop.PlannedHectares);
        var sownTotal = entries.Sum(e => e.Sown.SownHectares);

        return new CampaignPlanProgressResponse
        {
            CampaignId = campaign.Id,
            PlannedHectares = planned,
            SownHectares = sownTotal,
            Progress = SowingProgress.Ratio(sownTotal, planned),
            Crops = entries
                .GroupBy(e => e.Crop.Crop)
                .Select(g =>
                {
                    var cropPlanned = g.Sum(e => e.Crop.PlannedHectares);
                    var cropSown = g.Sum(e => e.Sown.SownHectares);
                    return new CropPlanProgressResponse
                    {
                        Crop = g.Key,
                        PlannedHectares = cropPlanned,
                        SownHectares = cropSown,
                        Progress = SowingProgress.Ratio(cropSown, cropPlanned)
                    };
                })
                .OrderByDescending(c => c.PlannedHectares)
                .ToList(),
            Entries = entries.Select(e => new PlanEntryProgressResponse
            {
                LotCropId = e.Crop.Id,
                LotId = e.Lot.Id,
                LotName = e.Lot.Name,
                Crop = e.Crop.Crop,
                Sequence = e.Crop.Sequence,
                PlannedHectares = e.Crop.PlannedHectares,
                SownHectares = e.Sown.SownHectares,
                Progress = SowingProgress.Ratio(e.Sown.SownHectares, e.Crop.PlannedHectares),
                PlannedSowingDate = e.Crop.PlannedSowingDate,
                ActualSowingDate = e.Sown.ActualSowingDate
            }).ToList()
        };
    }

    public async Task<CampaignPlanSuggestionResponse> GetSuggestionAsync(
        Guid farmId,
        Guid campaignId,
        Guid? sourceCampaignId,
        string firebaseUid,
        CancellationToken cancellationToken = default)
    {
        await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaigns = await _campaignRepository.GetByFarmAsync(farmId, cancellationToken);
        var target = campaigns.FirstOrDefault(c => c.Id == campaignId)
            ?? throw new EntityNotFoundException("Campaña", campaignId);

        Campaign? source;
        if (sourceCampaignId.HasValue)
        {
            source = campaigns.FirstOrDefault(c => c.Id == sourceCampaignId)
                ?? throw new EntityNotFoundException("Campaña", sourceCampaignId.Value);
            if (source.Id == target.Id)
                throw new DomainValidationException(nameof(sourceCampaignId), "Elegí otra campaña como base.");
        }
        else
        {
            source = campaigns.Where(c => c.StartsOn < target.StartsOn).MaxBy(c => c.StartsOn);
        }

        if (source == null)
            return new CampaignPlanSuggestionResponse();

        var lots = await _lotRepository.GetByFarmAsync(farmId, cancellationToken);

        return new CampaignPlanSuggestionResponse
        {
            SourceCampaignId = source.Id,
            SourceCampaignName = source.Name,
            Entries = lots
                .SelectMany(l => l.CropsIn(source.Id)
                    .Where(c => !l.CropsIn(target.Id).Any(t => t.Sequence == c.Sequence))
                    .OrderBy(c => c.Sequence)
                    .Select(c => Suggest(l, c)))
                .ToList()
        };
    }

    public async Task<CampaignPlanEntryResponse> AddAsync(Guid farmId, Guid campaignId, NewCampaignPlanEntryRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);

        var lot = await _lotRepository.GetByIdAsync(farmId, request.LotId!.Value, cancellationToken)
            ?? throw new EntityNotFoundException("Lote", request.LotId.Value);

        var lotCrop = lot.PlanCrop(campaign.Id, PlanOf(request));
        await _lotRepository.AddCropAsync(lotCrop, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var sown = await ComputeSownAsync(farmId, campaign.Id, new[] { lot }, cancellationToken);
        return ToResponse(lot, lotCrop, sown);
    }

    public async Task<IReadOnlyList<CampaignPlanEntryResponse>> AddBatchAsync(Guid farmId, Guid campaignId, CampaignPlanBatchRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);

        var lotIds = request.Entries.Select(e => e.LotId!.Value).Distinct().ToList();
        var lots = await _lotRepository.GetByIdsAsync(farmId, lotIds, cancellationToken);
        EntityLookup.EnsureAllFound(lotIds, lots, l => l.Id, "Lote");

        // El lote valida que no se repita primera o segunda, también entre los cultivos de este mismo pedido.
        var created = request.Entries
            .Select(e =>
            {
                var lot = lots.First(l => l.Id == e.LotId);
                return (Lot: lot, Crop: lot.PlanCrop(campaign.Id, PlanOf(e)));
            })
            .ToList();

        foreach (var (_, crop) in created)
            await _lotRepository.AddCropAsync(crop, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var sown = await ComputeSownAsync(farmId, campaign.Id, lots, cancellationToken);
        return created.Select(c => ToResponse(c.Lot, c.Crop, sown)).ToList();
    }

    public async Task<CampaignPlanEntryResponse> UpdateAsync(Guid farmId, Guid campaignId, Guid lotCropId, CampaignPlanEntryRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);
        var (lot, lotCrop) = await GetPlannedCropAsync(farmId, campaign.Id, lotCropId, cancellationToken);

        var sown = await ComputeSownAsync(farmId, campaign.Id, new[] { lot }, cancellationToken);
        if (lotCrop.Crop != request.Crop && sown[lotCrop.Id].IsSown && !access.IsOwner)
            throw new UnauthorizedAccessException(OnlyOwnerChangesSownCropMessage);

        lot.UpdateCropPlan(lotCrop.Id, PlanOf(request));
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        // Con doble cultivo, cambiar la fecha planificada puede mover una siembra de un cultivo al otro.
        sown = await ComputeSownAsync(farmId, campaign.Id, new[] { lot }, cancellationToken);
        return ToResponse(lot, lotCrop, sown);
    }

    public async Task DeleteAsync(Guid farmId, Guid campaignId, Guid lotCropId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);
        var (lot, lotCrop) = await GetPlannedCropAsync(farmId, campaign.Id, lotCropId, cancellationToken);

        var sown = await ComputeSownAsync(farmId, campaign.Id, new[] { lot }, cancellationToken);
        if (sown[lotCrop.Id].IsSown && !access.IsOwner)
            throw new UnauthorizedAccessException(OnlyOwnerRemovesSownCropMessage);

        _lotRepository.RemoveCrop(lot.RemoveCrop(lotCrop.Id));
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Dueño o miembro activo (si no, 404); entre los miembros, solo el agrónomo (si no, 403). El campo no puede estar
    /// archivado.
    /// </summary>
    private Task<FarmAccess> GetEditorAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken) =>
        _farmAccessService.GetEditAccessAsync(farmId, firebaseUid, a => a.CanEditCampaignPlan, CannotEditPlanMessage, cancellationToken);

    /// <summary>Quién mira, la campaña, los lotes activos y cuánto se sembró de cada cultivo del plan.</summary>
    private async Task<(FarmAccess Access, Campaign Campaign, IReadOnlyList<Lot> Lots, IReadOnlyDictionary<Guid, SownCrop> Sown)> LoadPlanAsync(
        Guid farmId,
        Guid campaignId,
        string firebaseUid,
        CancellationToken cancellationToken)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);
        var lots = await _lotRepository.GetByFarmAsync(farmId, cancellationToken);
        var sown = await ComputeSownAsync(farmId, campaign.Id, lots, cancellationToken);
        return (access, campaign, lots, sown);
    }

    private async Task<Campaign> GetCampaignAsync(Guid farmId, Guid campaignId, CancellationToken cancellationToken) =>
        await _campaignRepository.GetByIdAsync(farmId, campaignId, cancellationToken)
            ?? throw new EntityNotFoundException("Campaña", campaignId);

    /// <summary>El cultivo tiene que ser de un lote activo del campo y de esta campaña; si no, 404.</summary>
    private async Task<(Lot Lot, LotCrop Crop)> GetPlannedCropAsync(Guid farmId, Guid campaignId, Guid lotCropId, CancellationToken cancellationToken)
    {
        var lot = await _lotRepository.GetByCropIdAsync(farmId, lotCropId, cancellationToken);
        var lotCrop = lot?.Crops.FirstOrDefault(c => c.Id == lotCropId && c.CampaignId == campaignId)
            ?? throw new EntityNotFoundException("Cultivo del plan", lotCropId);

        return (lot!, lotCrop);
    }

    private async Task<IReadOnlyDictionary<Guid, SownCrop>> ComputeSownAsync(
        Guid farmId,
        Guid campaignId,
        IReadOnlyCollection<Lot> lots,
        CancellationToken cancellationToken)
    {
        var labors = await _farmActivityRepository.GetFieldLaborsAsync(farmId, campaignId, cancellationToken);
        return SowingProgress.Compute(lots.SelectMany(l => l.CropsIn(campaignId)), labors);
    }

    private static CropPlan PlanOf(CampaignPlanEntryRequest request) => new(
        request.Crop!.Value,
        request.Sequence!.Value,
        request.Variety,
        request.SeedingRate,
        request.SeedingRateUnit,
        request.PlannedHectares,
        request.PlannedSowingDate,
        request.ExpectedHarvestDate,
        request.ExpectedYieldKgPerHa);

    private static CampaignPlanEntryResponse ToResponse(Lot lot, LotCrop crop, IReadOnlyDictionary<Guid, SownCrop> sown)
    {
        var progress = sown.TryGetValue(crop.Id, out var s) ? s : SownCrop.None;
        return new CampaignPlanEntryResponse
        {
            Id = crop.Id,
            LotId = lot.Id,
            Crop = crop.Crop,
            Sequence = crop.Sequence,
            Variety = crop.Variety,
            SeedingRate = crop.SeedingRate,
            SeedingRateUnit = crop.SeedingRateUnit,
            PlannedHectares = crop.PlannedHectares,
            ExceedsLotHectares = crop.PlannedHectares > lot.Hectares,
            PlannedSowingDate = crop.PlannedSowingDate,
            ExpectedHarvestDate = crop.ExpectedHarvestDate,
            ExpectedYieldKgPerHa = crop.ExpectedYieldKgPerHa,
            ActualSowingDate = progress.ActualSowingDate,
            SownHectares = progress.SownHectares,
            Progress = SowingProgress.Ratio(progress.SownHectares, crop.PlannedHectares),
            IsSown = progress.IsSown
        };
    }

    /// <summary>El cultivo con la rotación sugerida; si rota, sin variedad, densidad ni rinde esperado. Fechas corridas un año.</summary>
    private static CampaignPlanSuggestedEntryResponse Suggest(Lot lot, LotCrop crop)
    {
        var next = CropRotation.Next(crop.Crop);
        var rotated = next != crop.Crop;

        return new CampaignPlanSuggestedEntryResponse
        {
            LotId = lot.Id,
            LotName = lot.Name,
            LotHectares = lot.Hectares,
            SourceCrop = crop.Crop,
            Crop = next,
            Sequence = crop.Sequence,
            Rotated = rotated,
            Variety = rotated ? null : crop.Variety,
            SeedingRate = rotated ? null : crop.SeedingRate,
            SeedingRateUnit = rotated ? null : crop.SeedingRateUnit,
            PlannedHectares = crop.PlannedHectares,
            PlannedSowingDate = crop.PlannedSowingDate?.AddYears(1),
            ExpectedHarvestDate = crop.ExpectedHarvestDate?.AddYears(1),
            ExpectedYieldKgPerHa = rotated ? null : crop.ExpectedYieldKgPerHa
        };
    }
}
