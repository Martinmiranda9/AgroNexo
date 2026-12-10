namespace AgroNexo.Domain.Enums;

/// <summary>Por qué un CUIT no está en verde. La interfaz arma el texto de cada uno.</summary>
public enum TaxAlertReason
{
    /// <summary>Nunca se cargó una consulta (rojo).</summary>
    NeverChecked = 1,

    /// <summary>SISA en Estado 2 (naranja).</summary>
    SisaState2 = 2,

    /// <summary>SISA en Estado 3 (rojo).</summary>
    SisaState3 = 3,

    /// <summary>SISA inactivo (rojo).</summary>
    SisaInactive = 4,

    /// <summary>No inscripto en el SISA (rojo).</summary>
    SisaNotRegistered = 5,

    /// <summary>RENSPA vencido (rojo).</summary>
    RenspaExpired = 6,

    /// <summary>RENSPA sin actualizar (naranja).</summary>
    RenspaOutdated = 7,

    /// <summary>Domicilio fiscal electrónico sin revisar (naranja).</summary>
    ElectronicAddressNotChecked = 8,

    /// <summary>La última consulta tiene más de 30 días (naranja).</summary>
    StaleCheck = 9
}
