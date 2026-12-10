namespace AgroNexo.Domain.Enums;

/// <summary>Estado del CUIT en el SISA (Sistema de Información Simplificado Agrícola), tal como lo consultó el contador.</summary>
public enum SisaStatus
{
    /// <summary>Estado 1: sin observaciones.</summary>
    State1 = 1,

    /// <summary>Estado 2: con observaciones; le retienen más.</summary>
    State2 = 2,

    /// <summary>Estado 3: la máxima retención y sin carta de porte.</summary>
    State3 = 3,

    Inactive = 4,
    NotRegistered = 5
}
