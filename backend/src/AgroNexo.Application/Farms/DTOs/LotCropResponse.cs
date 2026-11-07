using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Cultivo de un lote en una campaña, con su plan y la etapa en la que está hoy.
/// </summary>
public class LotCropResponse
{
    public Guid Id { get; set; }
    public Guid CampaignId { get; set; }
    public CropType Crop { get; set; }
    public CropSequence Sequence { get; set; }
    public string? Variety { get; set; }
    public decimal? SeedingRate { get; set; }
    public SeedingRateUnit? SeedingRateUnit { get; set; }
    public decimal PlannedHectares { get; set; }
    public DateOnly? PlannedSowingDate { get; set; }
    public DateOnly? SowingDate { get; set; }
    public DateOnly? ExpectedHarvestDate { get; set; }
    public CropPhase Phase { get; set; }
}
