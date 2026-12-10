namespace AgroNexo.Domain.Enums;

/// <summary>Qué vence para un CUIT.</summary>
public enum TaxDeadlineKind
{
    /// <summary>IVA.</summary>
    Vat = 1,

    /// <summary>Ganancias.</summary>
    IncomeTax = 2,

    /// <summary>Bienes Personales.</summary>
    PersonalAssets = 3,

    /// <summary>Ingresos Brutos.</summary>
    GrossIncome = 4,

    /// <summary>F.931 (cargas sociales).</summary>
    Form931 = 5,

    /// <summary>Información productiva del SISA.</summary>
    SisaProductiveInfo = 6,

    Other = 7
}
