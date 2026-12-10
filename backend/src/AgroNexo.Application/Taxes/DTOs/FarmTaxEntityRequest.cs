using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>
/// Alta o corrección de un CUIT del campo: sus datos fiscales y su participación en el campo. El CUIT va con o sin
/// guiones; el dígito verificador lo valida el dominio.
/// </summary>
public class FarmTaxEntityRequest
{
    [Required(ErrorMessage = "El CUIT es obligatorio.")]
    [MaxLength(13, ErrorMessage = "El CUIT tiene 11 dígitos.")]
    public string Cuit { get; set; } = string.Empty;

    [Required(ErrorMessage = "La razón social es obligatoria.")]
    [MaxLength(150, ErrorMessage = "La razón social no puede superar los 150 caracteres.")]
    public string LegalName { get; set; } = string.Empty;

    [Required(ErrorMessage = "El tipo de persona es obligatorio.")]
    public TaxEntityType? Type { get; set; }

    [Required(ErrorMessage = "La condición frente al IVA es obligatoria.")]
    public VatCondition? VatCondition { get; set; }

    [MaxLength(100, ErrorMessage = "La provincia no puede superar los 100 caracteres.")]
    public string? Province { get; set; }

    public bool HasMultilateralAgreement { get; set; }

    /// <summary>Participación del CUIT en el campo; si no viene, 100 %.</summary>
    [Range(0.01, 100, ErrorMessage = "La participación tiene que ser mayor a 0 y hasta 100 %.")]
    public decimal? SharePercent { get; set; }
}
