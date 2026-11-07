using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Insumo de una orden: lo recomendado (producto, tipo, dosis y unidad) y, al finalizar, la dosis que se aplicó. Se crea
/// desde <see cref="FarmActivity"/>.
/// </summary>
public class FarmActivityInput : BaseEntity
{
    public const int ProductNameMaxLength = 120;
    public const decimal DoseMax = 1_000_000m;

    /// <summary>
    /// Diferencia entre lo aplicado y lo recomendado a partir de la cual se resalta: 10 % o más (1,8 contra 2 l/ha se
    /// resalta, como en la historia del contratista del plan).
    /// </summary>
    public const decimal DeviationThreshold = 0.10m;

    public Guid ActivityId { get; private set; }
    public int Position { get; private set; }
    public string ProductName { get; private set; } = string.Empty;
    public FarmInputType Type { get; private set; }
    public decimal Dose { get; private set; }
    public InputDoseUnit DoseUnit { get; private set; }

    /// <summary>Dosis que realmente se aplicó, en la misma unidad; <c>null</c> mientras no se ejecutó.</summary>
    public decimal? AppliedDose { get; private set; }

    // Parameterless constructor for EF Core
    protected FarmActivityInput()
    {
    }

    internal FarmActivityInput(Guid activityId, int position, FarmInputPlan plan)
    {
        if (plan == null)
            throw new DomainValidationException(nameof(ProductName), "El insumo es obligatorio.");

        if (string.IsNullOrWhiteSpace(plan.ProductName))
            throw new DomainValidationException(nameof(ProductName), "Escribí el producto.");

        var name = plan.ProductName.Trim();
        if (name.Length > ProductNameMaxLength)
            throw new DomainValidationException(nameof(ProductName), $"El producto no puede superar los {ProductNameMaxLength} caracteres.");

        if (!Enum.IsDefined(plan.Type))
            throw new DomainValidationException(nameof(Type), "El tipo de insumo no es válido.");

        if (!Enum.IsDefined(plan.DoseUnit))
            throw new DomainValidationException(nameof(DoseUnit), "La unidad de la dosis no es válida.");

        Id = Guid.NewGuid();
        ActivityId = activityId;
        Position = position;
        ProductName = name;
        Type = plan.Type;
        Dose = NormalizeDose(plan.Dose, nameof(Dose));
        DoseUnit = plan.DoseUnit;
        CreatedAt = DateTime.UtcNow;
    }

    /// <summary>Cuánto se apartó lo aplicado de lo recomendado (0,1 = 10 %); <c>null</c> sin dato.</summary>
    public decimal? Deviation => AppliedDose.HasValue ? Math.Round((AppliedDose.Value - Dose) / Dose, 4) : null;

    public bool DeviatesFromRecommended => Deviation.HasValue && Math.Abs(Deviation.Value) >= DeviationThreshold;

    internal void RecordApplied(decimal? appliedDose)
    {
        AppliedDose = appliedDose.HasValue ? NormalizeDose(appliedDose.Value, nameof(AppliedDose)) : null;
    }

    /// <summary>Total de producto para una superficie: la dosis por las hectáreas, en litros, kilos o semillas.</summary>
    public static (decimal Amount, InputTotalUnit Unit) Total(decimal dose, InputDoseUnit unit, decimal hectares) => unit switch
    {
        InputDoseUnit.LitersPerHectare => (Math.Round(dose * hectares, 2), InputTotalUnit.Liters),
        InputDoseUnit.KilogramsPerHectare => (Math.Round(dose * hectares, 2), InputTotalUnit.Kilograms),
        InputDoseUnit.CubicCentimetersPerHectare => (Math.Round(dose * hectares / 1000m, 2), InputTotalUnit.Liters),
        InputDoseUnit.SeedsPerSquareMeter => (Math.Round(dose * hectares * 10_000m, 0), InputTotalUnit.Seeds),
        _ => throw new DomainValidationException(nameof(DoseUnit), "La unidad de la dosis no es válida.")
    };

    private static decimal NormalizeDose(decimal dose, string field)
    {
        if (dose <= 0 || dose > DoseMax)
            throw new DomainValidationException(field, "La dosis tiene que ser mayor a cero.");

        return dose;
    }
}
