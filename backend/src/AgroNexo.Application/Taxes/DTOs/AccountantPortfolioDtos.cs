using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>Qué tipo de aviso es en la cartera del contador; el orden es el de importancia.</summary>
public enum PortfolioAlertKind
{
    /// <summary>Semáforo fiscal en rojo (incluye nunca consultado).</summary>
    FiscalRed = 1,

    /// <summary>Un vencimiento pendiente con la fecha pasada.</summary>
    DeadlineOverdue = 2,

    /// <summary>Un vencimiento pendiente en los próximos 7 días.</summary>
    DeadlineThisWeek = 3,

    /// <summary>Documentos esperados que faltan en el mes, sin cerrar.</summary>
    MissingDocuments = 4
}

public class PortfolioFarmResponse
{
    public Guid FarmId { get; set; }
    public string Name { get; set; } = string.Empty;
}

public class PortfolioDeadlineResponse
{
    public Guid Id { get; set; }
    public TaxDeadlineKind Kind { get; set; }
    public string? Title { get; set; }
    public DateOnly DueOn { get; set; }
    public int DaysUntilDue { get; set; }
    public bool IsOverdue { get; set; }
}

/// <summary>Un CUIT de la cartera, con todo lo que el contador mira de un vistazo.</summary>
public class PortfolioRowResponse
{
    public Guid TaxEntityId { get; set; }
    public string Cuit { get; set; } = string.Empty;
    public string LegalName { get; set; } = string.Empty;
    public string ProducerName { get; set; } = string.Empty;

    /// <summary>Los campos del contador donde está este CUIT, por nombre.</summary>
    public List<PortfolioFarmResponse> Farms { get; set; } = new();

    public TaxTrafficLight Light { get; set; }
    public List<TaxAlertReason> Reasons { get; set; } = new();
    public int? DaysSinceCheck { get; set; }

    public int ExpectedCount { get; set; }
    public int ReceivedCount { get; set; }
    public int MissingCount { get; set; }

    /// <summary>El vencimiento pendiente más cercano (los vencidos primero); <c>null</c> si no hay.</summary>
    public PortfolioDeadlineResponse? NextDeadline { get; set; }

    public int OverdueCount { get; set; }
    public int DueThisWeekCount { get; set; }

    public MonthlyCloseStatus CloseStatus { get; set; } = MonthlyCloseStatus.Pending;
}

public class PortfolioAlertResponse
{
    public PortfolioAlertKind Kind { get; set; }
    public Guid TaxEntityId { get; set; }
    public string Cuit { get; set; } = string.Empty;
    public string LegalName { get; set; } = string.Empty;

    /// <summary>El campo al que lleva el aviso (el primero del CUIT, por nombre).</summary>
    public Guid FarmId { get; set; }
    public string FarmName { get; set; } = string.Empty;

    /// <summary>Por qué está en rojo (solo para <see cref="PortfolioAlertKind.FiscalRed"/>).</summary>
    public List<TaxAlertReason> Reasons { get; set; } = new();

    /// <summary>El vencimiento (solo para los avisos de vencimientos).</summary>
    public PortfolioDeadlineResponse? Deadline { get; set; }

    /// <summary>Cuántos documentos faltan (solo para <see cref="PortfolioAlertKind.MissingDocuments"/>).</summary>
    public int? MissingCount { get; set; }
}

public class PortfolioSummaryResponse
{
    public int TaxEntityCount { get; set; }
    public int RedCount { get; set; }
    public int OrangeCount { get; set; }
    public int OverdueCount { get; set; }
    public int DueThisWeekCount { get; set; }
    public int MissingDocumentCount { get; set; }
    public int ClosedCount { get; set; }
}

/// <summary>La cartera del contador: cada CUIT de sus campos y los avisos, del más importante al menos.</summary>
public class AccountantPortfolioResponse
{
    /// <summary>El mes de los documentos y del cierre, <c>AAAA-MM</c>.</summary>
    public string Month { get; set; } = string.Empty;

    public string CurrentMonth { get; set; } = string.Empty;
    public PortfolioSummaryResponse Summary { get; set; } = new();
    public List<PortfolioRowResponse> Rows { get; set; } = new();
    public List<PortfolioAlertResponse> Alerts { get; set; } = new();
}
