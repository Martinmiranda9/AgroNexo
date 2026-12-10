using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Plan de una campaña: una fila por lote activo con sus cultivos (de primera y de segunda), los totales planificados
/// por cultivo y las variedades que ya se usaron en el campo, para sugerirlas.
/// </summary>
public class CampaignPlanResponse
{
    public Guid CampaignId { get; set; }
    public string CampaignName { get; set; } = string.Empty;

    /// <summary>Quien mira carga y corrige el plan: el productor dueño o el agrónomo del equipo, con el campo sin archivar.</summary>
    public bool CanEdit { get; set; }

    /// <summary>Quien mira puede cambiar el cultivo o sacar uno ya sembrado: solo el productor dueño.</summary>
    public bool CanChangeSownCrops { get; set; }

    /// <summary>Lotes activos del campo, por nombre; los que no tienen cultivo en la campaña vienen sin entradas.</summary>
    public List<CampaignPlanLotResponse> Lots { get; set; } = new();

    /// <summary>Hectáreas planificadas por cultivo, de mayor a menor.</summary>
    public List<CampaignPlanCropTotalResponse> CropTotals { get; set; } = new();

    /// <summary>Variedades cargadas en el campo (en cualquier campaña), por cultivo.</summary>
    public List<CropVarietiesResponse> Varieties { get; set; } = new();
}

public class CampaignPlanLotResponse
{
    public Guid LotId { get; set; }
    public string LotName { get; set; } = string.Empty;
    public decimal LotHectares { get; set; }

    /// <summary>Cultivos del lote en la campaña: primero el de primera.</summary>
    public List<CampaignPlanEntryResponse> Entries { get; set; } = new();
}

/// <summary>
/// Un cultivo del plan con lo que va sembrado, según las actividades de Siembra del lote en proceso o finalizadas.
/// </summary>
public class CampaignPlanEntryResponse
{
    public Guid Id { get; set; }
    public Guid LotId { get; set; }
    public CropType Crop { get; set; }
    public CropSequence Sequence { get; set; }
    public string? Variety { get; set; }
    public decimal? SeedingRate { get; set; }
    public SeedingRateUnit? SeedingRateUnit { get; set; }
    public decimal PlannedHectares { get; set; }

    /// <summary>Las hectáreas planificadas superan las del lote: solo un aviso.</summary>
    public bool ExceedsLotHectares { get; set; }

    public DateOnly? PlannedSowingDate { get; set; }
    public DateOnly? ExpectedHarvestDate { get; set; }

    /// <summary>Rinde esperado en kg/ha; <c>null</c> si no se cargó.</summary>
    public decimal? ExpectedYieldKgPerHa { get; set; }

    /// <summary>Fecha de la primera siembra en proceso o finalizada; <c>null</c> si todavía no se sembró.</summary>
    public DateOnly? ActualSowingDate { get; set; }

    public decimal SownHectares { get; set; }

    /// <summary>Sembrado sobre planificado, entre 0 y 1.</summary>
    public decimal Progress { get; set; }

    /// <summary>Tiene alguna siembra en proceso o finalizada.</summary>
    public bool IsSown { get; set; }
}

public class CampaignPlanCropTotalResponse
{
    public CropType Crop { get; set; }
    public decimal PlannedHectares { get; set; }
    public int LotCount { get; set; }
}

public class CropVarietiesResponse
{
    public CropType Crop { get; set; }
    public List<string> Varieties { get; set; } = new();
}
