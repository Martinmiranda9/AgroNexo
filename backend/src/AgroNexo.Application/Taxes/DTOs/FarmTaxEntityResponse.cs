using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>Un CUIT que explota el campo, con sus datos fiscales y su participación.</summary>
public class FarmTaxEntityResponse
{
    /// <summary>Id del CUIT (el mismo en todos los campos donde está).</summary>
    public Guid Id { get; set; }

    /// <summary>Los 11 dígitos, sin guiones.</summary>
    public string Cuit { get; set; } = string.Empty;

    /// <summary>Con guiones, para mostrar: 20-12345678-6.</summary>
    public string FormattedCuit { get; set; } = string.Empty;

    public string LegalName { get; set; } = string.Empty;
    public TaxEntityType Type { get; set; }
    public VatCondition VatCondition { get; set; }
    public string? Province { get; set; }
    public bool HasMultilateralAgreement { get; set; }
    public decimal SharePercent { get; set; }

    /// <summary>Semáforo fiscal del CUIT (M14.2).</summary>
    public TaxStatusSummaryResponse Status { get; set; } = new();
}
