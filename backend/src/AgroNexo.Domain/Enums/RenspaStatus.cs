namespace AgroNexo.Domain.Enums;

/// <summary>Estado del RENSPA (Registro Nacional Sanitario de Productores Agropecuarios) del CUIT.</summary>
public enum RenspaStatus
{
    /// <summary>Vigente.</summary>
    Current = 1,

    /// <summary>Vencido.</summary>
    Expired = 2,

    /// <summary>Sin actualizar.</summary>
    Outdated = 3
}
