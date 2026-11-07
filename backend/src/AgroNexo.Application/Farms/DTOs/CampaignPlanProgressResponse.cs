using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Planificado contra sembrado de una campaña: el total, por cultivo y por cultivo de cada lote. Lo sembrado sale de las
/// actividades de Siembra del lote: una finalizada suma sus hectáreas (o todo lo planificado si no las cargaron) y una
/// en proceso, las que lleva si las cargaron. Nunca más que lo planificado.
/// </summary>
public class CampaignPlanProgressResponse
{
    public Guid CampaignId { get; set; }
    public decimal PlannedHectares { get; set; }
    public decimal SownHectares { get; set; }

    /// <summary>Avance entre 0 y 1.</summary>
    public decimal Progress { get; set; }

    /// <summary>Por cultivo, de más a menos hectáreas planificadas.</summary>
    public List<CropPlanProgressResponse> Crops { get; set; } = new();

    /// <summary>Por cultivo de cada lote, ordenados por lote y de primera a segunda.</summary>
    public List<PlanEntryProgressResponse> Entries { get; set; } = new();
}

public class CropPlanProgressResponse
{
    public CropType Crop { get; set; }
    public decimal PlannedHectares { get; set; }
    public decimal SownHectares { get; set; }
    public decimal Progress { get; set; }
}

public class PlanEntryProgressResponse
{
    public Guid LotCropId { get; set; }
    public Guid LotId { get; set; }
    public string LotName { get; set; } = string.Empty;
    public CropType Crop { get; set; }
    public CropSequence Sequence { get; set; }
    public decimal PlannedHectares { get; set; }
    public decimal SownHectares { get; set; }
    public decimal Progress { get; set; }
    public DateOnly? PlannedSowingDate { get; set; }
    public DateOnly? ActualSowingDate { get; set; }
}
