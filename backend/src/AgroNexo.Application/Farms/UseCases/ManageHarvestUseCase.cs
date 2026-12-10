using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// Rinde por lote de la campaña (M14.6): cuánto se cosechó de cada cultivo del plan, en ha, kg y kg/ha, contra el rinde
/// esperado. Sale de las órdenes de cosecha finalizadas con producción o de la carga a mano, que manda. Lo ve todo el
/// equipo; cargan a mano el productor dueño y el agrónomo. Campo archivado, solo lectura.
/// </summary>
public class ManageHarvestUseCase : IManageHarvestUseCase
{
    private const string CannotRecordHarvestMessage =
        "Solo el productor o el ingeniero agrónomo del equipo pueden cargar la cosecha.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ICampaignRepository _campaignRepository;
    private readonly ILotRepository _lotRepository;
    private readonly IFarmActivityRepository _farmActivityRepository;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageHarvestUseCase(
        IFarmAccessService farmAccessService,
        ICampaignRepository campaignRepository,
        ILotRepository lotRepository,
        IFarmActivityRepository farmActivityRepository,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _farmAccessService = farmAccessService;
        _campaignRepository = campaignRepository;
        _lotRepository = lotRepository;
        _farmActivityRepository = farmActivityRepository;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    public async Task<CampaignHarvestResponse> GetAsync(Guid farmId, Guid campaignId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);
        var lots = await _lotRepository.GetByFarmAsync(farmId, cancellationToken);
        var harvests = await ComputeAsync(farmId, campaign.Id, lots, cancellationToken);

        var entries = lots
            .SelectMany(l => l.CropsIn(campaign.Id).OrderBy(c => c.Sequence).Select(c => ToResponse(l, c, harvests[c.Id])))
            .ToList();

        return new CampaignHarvestResponse
        {
            CampaignId = campaign.Id,
            CampaignName = campaign.Name,
            CanEdit = !access.Farm.IsArchived && access.CanRecordHarvest,
            Entries = entries,
            Crops = entries
                .GroupBy(e => e.Crop)
                .Select(g =>
                {
                    var harvested = g.Where(e => e.TotalYieldKg.HasValue).ToList();
                    var hectares = harvested.Sum(e => e.HarvestedHectares ?? 0m);
                    var kg = harvested.Sum(e => e.TotalYieldKg!.Value);
                    var expected = g.Where(e => e.ExpectedProductionKg.HasValue).ToList();

                    return new HarvestCropTotalResponse
                    {
                        Crop = g.Key,
                        PlannedHectares = g.Sum(e => e.PlannedHectares),
                        HarvestedHectares = hectares,
                        TotalYieldKg = kg,
                        YieldKgPerHa = hectares > 0 ? HarvestYield.KgPerHectare(kg, hectares) : null,
                        ExpectedProductionKg = expected.Count > 0 ? expected.Sum(e => e.ExpectedProductionKg!.Value) : null,
                        LotCount = g.Select(e => e.LotId).Distinct().Count(),
                        HarvestedLotCount = harvested.Select(e => e.LotId).Distinct().Count()
                    };
                })
                .OrderByDescending(t => t.PlannedHectares)
                .ToList()
        };
    }

    public async Task<HarvestEntryResponse> RecordAsync(
        Guid farmId,
        Guid campaignId,
        Guid lotCropId,
        HarvestRequest request,
        string firebaseUid,
        CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);
        var (lot, lotCrop) = await GetPlannedCropAsync(farmId, campaign.Id, lotCropId, cancellationToken);

        var harvestedOn = request.HarvestedOn!.Value;
        if (harvestedOn > FarmCalendar.Today(_clock))
            throw new DomainValidationException(nameof(request.HarvestedOn), "La fecha de cosecha no puede ser futura.");

        var hectares = request.HarvestedHectares ?? lotCrop.PlannedHectares;
        lot.RecordCropHarvest(lotCrop.Id, new HarvestRecord(hectares, TotalKgOf(request, hectares), request.MoisturePercent, harvestedOn));
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var harvests = await ComputeAsync(farmId, campaign.Id, new[] { lot }, cancellationToken);
        return ToResponse(lot, lotCrop, harvests[lotCrop.Id]);
    }

    public async Task<HarvestEntryResponse> ClearAsync(Guid farmId, Guid campaignId, Guid lotCropId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await GetEditorAccessAsync(farmId, firebaseUid, cancellationToken);
        var campaign = await GetCampaignAsync(farmId, campaignId, cancellationToken);
        var (lot, lotCrop) = await GetPlannedCropAsync(farmId, campaign.Id, lotCropId, cancellationToken);

        lot.ClearCropHarvest(lotCrop.Id);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var harvests = await ComputeAsync(farmId, campaign.Id, new[] { lot }, cancellationToken);
        return ToResponse(lot, lotCrop, harvests[lotCrop.Id]);
    }

    /// <summary>La producción va en kg totales o en kg/ha por las hectáreas cosechadas: una de las dos.</summary>
    private static decimal TotalKgOf(HarvestRequest request, decimal hectares)
    {
        if (request.TotalYieldKg.HasValue == request.YieldKgPerHa.HasValue)
            throw new DomainValidationException(nameof(request.TotalYieldKg), "Cargá la producción en kg totales o en kg/ha, una de las dos.");

        return request.TotalYieldKg ?? Math.Round(request.YieldKgPerHa!.Value * hectares, 2);
    }

    private Task<FarmAccess> GetEditorAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken) =>
        _farmAccessService.GetEditAccessAsync(farmId, firebaseUid, a => a.CanRecordHarvest, CannotRecordHarvestMessage, cancellationToken);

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

    private async Task<IReadOnlyDictionary<Guid, CropHarvest>> ComputeAsync(
        Guid farmId,
        Guid campaignId,
        IReadOnlyCollection<Lot> lots,
        CancellationToken cancellationToken)
    {
        var labors = await _farmActivityRepository.GetFieldLaborsAsync(farmId, campaignId, cancellationToken);
        return HarvestYield.Compute(lots.SelectMany(l => l.CropsIn(campaignId)), labors);
    }

    private static HarvestEntryResponse ToResponse(Lot lot, LotCrop crop, CropHarvest harvest)
    {
        var yieldKgPerHa = harvest.YieldKgPerHa;
        decimal? deviation = yieldKgPerHa.HasValue && crop.ExpectedYieldKgPerHa is > 0
            ? Math.Round((yieldKgPerHa.Value - crop.ExpectedYieldKgPerHa.Value) / crop.ExpectedYieldKgPerHa.Value, 4)
            : null;

        return new HarvestEntryResponse
        {
            LotCropId = crop.Id,
            LotId = lot.Id,
            LotName = lot.Name,
            Crop = crop.Crop,
            Sequence = crop.Sequence,
            Variety = crop.Variety,
            PlannedHectares = crop.PlannedHectares,
            ExpectedYieldKgPerHa = crop.ExpectedYieldKgPerHa,
            ExpectedProductionKg = crop.ExpectedYieldKgPerHa.HasValue
                ? Math.Round(crop.ExpectedYieldKgPerHa.Value * crop.PlannedHectares, 0, MidpointRounding.AwayFromZero)
                : null,
            Source = harvest.Source,
            HarvestedHectares = harvest.HarvestedHectares,
            TotalYieldKg = harvest.TotalYieldKg,
            YieldKgPerHa = yieldKgPerHa,
            MoisturePercent = harvest.MoisturePercent,
            HarvestedOn = harvest.HarvestedOn,
            OrderCount = harvest.OrderCount,
            YieldDeviation = deviation
        };
    }
}
