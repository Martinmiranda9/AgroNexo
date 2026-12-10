namespace AgroNexo.Domain.Enums;

/// <summary>En qué quedó un documento del mes.</summary>
public enum TaxDocumentStatus
{
    /// <summary>Recibido: se subió el archivo o el contador lo marcó como recibido.</summary>
    Received = 1,

    /// <summary>Revisado por el contador.</summary>
    Reviewed = 2
}
