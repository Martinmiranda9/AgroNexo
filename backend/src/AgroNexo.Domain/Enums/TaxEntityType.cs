namespace AgroNexo.Domain.Enums;

/// <summary>Forma jurídica del titular de un CUIT.</summary>
public enum TaxEntityType
{
    /// <summary>Persona humana.</summary>
    Individual = 1,

    /// <summary>Sociedad de hecho (SH).</summary>
    DeFactoPartnership = 2,

    /// <summary>Sociedad de responsabilidad limitada (SRL).</summary>
    LimitedLiabilityCompany = 3,

    /// <summary>Sociedad anónima (SA).</summary>
    Corporation = 4,

    /// <summary>Sociedad por acciones simplificada (SAS).</summary>
    SimplifiedCorporation = 5,

    /// <summary>Fideicomiso.</summary>
    Trust = 6
}
