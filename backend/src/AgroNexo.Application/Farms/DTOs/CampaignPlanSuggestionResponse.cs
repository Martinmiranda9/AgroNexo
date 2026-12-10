using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Plan sugerido a partir de otra campaña del campo (por defecto, la anterior): los cultivos de cada lote activo con la
/// rotación sugerida (soja ↔ maíz; el resto igual) y las fechas corridas un año. Si el cultivo rota, variedad y densidad
/// vienen vacías. No incluye los lugares (primera o segunda) que la campaña ya tiene cargados. No guarda nada.
/// </summary>
public class CampaignPlanSuggestionResponse
{
    /// <summary>Campaña de la que sale la sugerencia; <c>null</c> si no hay una anterior.</summary>
    public Guid? SourceCampaignId { get; set; }

    public string? SourceCampaignName { get; set; }

    public List<CampaignPlanSuggestedEntryResponse> Entries { get; set; } = new();
}

public class CampaignPlanSuggestedEntryResponse
{
    public Guid LotId { get; set; }
    public string LotName { get; set; } = string.Empty;
    public decimal LotHectares { get; set; }

    /// <summary>Cultivo que tuvo el lote en la campaña de origen.</summary>
    public CropType SourceCrop { get; set; }

    public CropType Crop { get; set; }
    public CropSequence Sequence { get; set; }

    /// <summary>El cultivo cambió por la rotación sugerida.</summary>
    public bool Rotated { get; set; }

    public string? Variety { get; set; }
    public decimal? SeedingRate { get; set; }
    public SeedingRateUnit? SeedingRateUnit { get; set; }
    public decimal PlannedHectares { get; set; }
    public DateOnly? PlannedSowingDate { get; set; }
    public DateOnly? ExpectedHarvestDate { get; set; }

    /// <summary>Rinde esperado de la campaña de origen; vacío si el cultivo rota.</summary>
    public decimal? ExpectedYieldKgPerHa { get; set; }
}
