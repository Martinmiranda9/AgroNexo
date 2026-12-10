using AgroNexo.Application.Common.DTOs;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Actividad, orden o tarea del campo como la ve un miembro del equipo.
/// </summary>
public class FarmActivityResponse
{
    public Guid Id { get; set; }
    public DateOnly Date { get; set; }
    public FarmActivityType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public FarmActivityStatus Status { get; set; }
    public DateTime? CompletedAt { get; set; }
    public decimal? HectaresWorked { get; set; }
    public DateTime CreatedAt { get; set; }
    public Guid? CampaignId { get; set; }

    /// <summary>Lote de la actividad; <c>null</c> si es del campo en general.</summary>
    public FarmActivityLotResponse? Lot { get; set; }

    public FarmActivityAuthorResponse Author { get; set; } = new();

    /// <summary>Tiene responsable, fecha planificada o insumos (y no es una tarea): en la interfaz se llama orden.</summary>
    public bool IsWorkOrder { get; set; }

    public DateOnly? PlannedDate { get; set; }

    /// <summary>Responsable del equipo o de afuera; <c>null</c> si no tiene.</summary>
    public FarmActivityAssigneeResponse? Assignee { get; set; }

    public FarmActivityVisibility Visibility { get; set; }

    /// <summary>Insumos recomendados, con el total para las hectáreas del lote y lo aplicado.</summary>
    public List<FarmActivityInputResponse> Inputs { get; set; } = new();

    /// <summary>Lo que realmente se hizo; <c>null</c> mientras no se cargó.</summary>
    public FarmActivityExecutionResponse? Execution { get; set; }

    /// <summary>Quien mira puede corregirla o borrarla: el productor dueño o quien la registró.</summary>
    public bool CanEdit { get; set; }

    /// <summary>Quien mira puede cambiarle el estado: el productor dueño, quien la registró o su responsable.</summary>
    public bool CanChangeStatus { get; set; }
}

public class FarmActivityLotResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Hectares { get; set; }
}

/// <summary>
/// Quién registró la actividad: el productor dueño o un profesional del equipo (con su rol).
/// </summary>
public class FarmActivityAuthorResponse
{
    public string Name { get; set; } = string.Empty;

    /// <summary>Rol del profesional; <c>null</c> si la registró el productor.</summary>
    public ProfessionalRole? Role { get; set; }
}

/// <summary>
/// Responsable de una orden o tarea: un profesional del equipo (con su participación y rol) o alguien de afuera.
/// </summary>
public class FarmActivityAssigneeResponse
{
    /// <summary>Participación en el campo; <c>null</c> si es de afuera del equipo.</summary>
    public Guid? MemberId { get; set; }

    public string Name { get; set; } = string.Empty;
    public ProfessionalRole? Role { get; set; }
    public bool IsExternal { get; set; }
}

/// <summary>
/// Insumo de una orden: lo recomendado, el total para el lote (dosis × hectáreas) y, al finalizar, lo aplicado y cuánto
/// se apartó de lo recomendado.
/// </summary>
public class FarmActivityInputResponse
{
    public Guid Id { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public FarmInputType Type { get; set; }
    public decimal Dose { get; set; }
    public InputDoseUnit DoseUnit { get; set; }

    /// <summary>Total recomendado para las hectáreas del lote; <c>null</c> si la orden no tiene lote.</summary>
    public decimal? TotalAmount { get; set; }

    public InputTotalUnit TotalUnit { get; set; }
    public decimal? AppliedDose { get; set; }

    /// <summary>Total aplicado sobre las hectáreas ejecutadas (o las del lote).</summary>
    public decimal? AppliedTotalAmount { get; set; }

    /// <summary>Aplicado contra recomendado (0,1 = 10 % más).</summary>
    public decimal? Deviation { get; set; }

    /// <summary>Se apartó más de un 10 % de lo recomendado.</summary>
    public bool DeviatesFromRecommended { get; set; }
}

/// <summary>
/// Lo ejecutado de una orden: fecha y hectáreas reales y una nota, con la diferencia de hectáreas contra el lote.
/// </summary>
public class FarmActivityExecutionResponse
{
    public DateOnly ExecutedOn { get; set; }
    public decimal? ExecutedHectares { get; set; }
    public string? Note { get; set; }

    /// <summary>Hectáreas ejecutadas contra las del lote (−0,04 = 4 % menos); <c>null</c> sin dato.</summary>
    public decimal? HectaresDeviation { get; set; }

    public bool HectaresDeviateFromPlanned { get; set; }

    /// <summary>Producción de una orden de cosecha: el cultivo cosechado, kg, humedad y kg/ha (si hay hectáreas).</summary>
    public Guid? HarvestLotCropId { get; set; }
    public decimal? HarvestedKg { get; set; }
    public decimal? MoisturePercent { get; set; }
    public decimal? YieldKgPerHa { get; set; }
}

/// <summary>
/// Detalle de una orden: todo lo de la lista más el dibujo del lote y el historial de estados.
/// </summary>
public class FarmActivityDetailResponse : FarmActivityResponse
{
    public List<CoordinateDto> LotBoundaryCoordinates { get; set; } = new();
    public List<FarmActivityStatusChangeResponse> StatusHistory { get; set; } = new();

    /// <summary>Quien mira puede mandarla por link al contratista (la puede corregir y sigue abierta).</summary>
    public bool CanShare { get; set; }
}

public class FarmActivityStatusChangeResponse
{
    public FarmActivityStatus? FromStatus { get; set; }
    public FarmActivityStatus ToStatus { get; set; }
    public DateTime ChangedAt { get; set; }

    /// <summary>Quién lo cambió: el productor, un profesional o "Contratista (link)".</summary>
    public string ChangedBy { get; set; } = string.Empty;

    public bool ViaShareLink { get; set; }
}
