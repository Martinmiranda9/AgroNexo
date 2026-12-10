namespace AgroNexo.Domain.Enums;

/// <summary>Cada cuánto se repite un vencimiento.</summary>
public enum TaxDeadlineRecurrence
{
    /// <summary>Todos los meses, el mismo día.</summary>
    Monthly = 1,

    /// <summary>Una vez por año, en una fecha.</summary>
    Yearly = 2,

    /// <summary>Una sola vez.</summary>
    Once = 3
}
