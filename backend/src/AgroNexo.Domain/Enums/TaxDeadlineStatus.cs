namespace AgroNexo.Domain.Enums;

/// <summary>Estado de un vencimiento.</summary>
public enum TaxDeadlineStatus
{
    Pending = 1,

    /// <summary>Presentado.</summary>
    Filed = 2,

    /// <summary>Pagado.</summary>
    Paid = 3
}
