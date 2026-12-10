namespace AgroNexo.Domain.Enums;

/// <summary>En qué quedó el mes de un CUIT para el contador.</summary>
public enum MonthlyCloseStatus
{
    /// <summary>Todavía no se empezó (también es el estado de un mes sin registro).</summary>
    Pending = 1,

    /// <summary>El contador lo está revisando.</summary>
    InReview = 2,

    /// <summary>Cerrado: sus documentos no se cambian hasta reabrirlo.</summary>
    Closed = 3
}
