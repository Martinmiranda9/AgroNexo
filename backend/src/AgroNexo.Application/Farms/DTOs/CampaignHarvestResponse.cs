using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Cosecha de la campaña: una fila por cultivo del plan (lote, cultivo, ha, producción y kg/ha) y los totales por
/// cultivo. Lo ve todo el equipo.
/// </summary>
public class CampaignHarvestResponse
{
    public Guid CampaignId { get; set; }
    public string CampaignName { get; set; } = string.Empty;

    /// <summary>Quien mira carga o corrige el rinde a mano: el productor dueño o el agrónomo, con el campo sin archivar.</summary>
    public bool CanEdit { get; set; }

    /// <summary>Cultivos del plan por lote (por nombre) y de primera a segunda.</summary>
    public List<HarvestEntryResponse> Entries { get; set; } = new();

    /// <summary>Totales por cultivo, de más a menos hectáreas planificadas.</summary>
    public List<HarvestCropTotalResponse> Crops { get; set; } = new();
}

public class HarvestEntryResponse
{
    public Guid LotCropId { get; set; }
    public Guid LotId { get; set; }
    public string LotName { get; set; } = string.Empty;
    public CropType Crop { get; set; }
    public CropSequence Sequence { get; set; }
    public string? Variety { get; set; }
    public decimal PlannedHectares { get; set; }

    public decimal? ExpectedYieldKgPerHa { get; set; }

    /// <summary>Rinde esperado por hectáreas planificadas, en kg; <c>null</c> sin rinde esperado.</summary>
    public decimal? ExpectedProductionKg { get; set; }

    public HarvestSource Source { get; set; }
    public decimal? HarvestedHectares { get; set; }
    public decimal? TotalYieldKg { get; set; }
    public decimal? YieldKgPerHa { get; set; }
    public decimal? MoisturePercent { get; set; }
    public DateOnly? HarvestedOn { get; set; }

    /// <summary>Órdenes de cosecha finalizadas con producción de este cultivo (cuentan solo si no hay carga a mano).</summary>
    public int OrderCount { get; set; }

    /// <summary>kg/ha logrados contra el esperado (0,1 = 10 % más); <c>null</c> sin alguno de los dos.</summary>
    public decimal? YieldDeviation { get; set; }
}

public class HarvestCropTotalResponse
{
    public CropType Crop { get; set; }
    public decimal PlannedHectares { get; set; }
    public decimal HarvestedHectares { get; set; }
    public decimal TotalYieldKg { get; set; }

    /// <summary>Promedio ponderado por hectáreas cosechadas; <c>null</c> si no se cosechó nada.</summary>
    public decimal? YieldKgPerHa { get; set; }

    /// <summary>Suma de lo esperado de los lotes con rinde esperado; <c>null</c> si ninguno lo tiene.</summary>
    public decimal? ExpectedProductionKg { get; set; }

    public int LotCount { get; set; }
    public int HarvestedLotCount { get; set; }
}
