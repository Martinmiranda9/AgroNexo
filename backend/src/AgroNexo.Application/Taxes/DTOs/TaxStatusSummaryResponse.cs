using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>El semáforo fiscal del CUIT hoy, sus motivos y la consulta vigente.</summary>
public class TaxStatusSummaryResponse
{
    public TaxTrafficLight Light { get; set; }

    /// <summary>Por qué no está en verde, del más grave al más leve; vacío si está en verde.</summary>
    public List<TaxAlertReason> Reasons { get; set; } = new();

    /// <summary>La consulta más reciente; <c>null</c> si nunca se consultó.</summary>
    public TaxStatusRecordResponse? Latest { get; set; }

    /// <summary>Días desde la última consulta; <c>null</c> si nunca se consultó.</summary>
    public int? DaysSinceCheck { get; set; }
}
