namespace AgroNexo.Domain.Enums;

/// <summary>Condición frente al IVA de un CUIT.</summary>
public enum VatCondition
{
    /// <summary>Responsable inscripto.</summary>
    RegisteredTaxpayer = 1,

    /// <summary>Monotributo.</summary>
    Monotax = 2,

    /// <summary>Exento.</summary>
    Exempt = 3
}
