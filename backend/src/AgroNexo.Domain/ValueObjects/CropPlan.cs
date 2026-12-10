using AgroNexo.Domain.Enums;

namespace AgroNexo.Domain.ValueObjects;

/// <summary>
/// Lo que se planifica de un cultivo en un lote para la campaña: qué, de primera o de segunda, con qué variedad y
/// densidad, sobre cuántas hectáreas, para cuándo y cuánto se espera que rinda (para el presupuesto). Sin hectáreas, se
/// toman las del lote.
/// </summary>
public sealed record CropPlan(
    CropType Crop,
    CropSequence Sequence,
    string? Variety,
    decimal? SeedingRate,
    SeedingRateUnit? SeedingRateUnit,
    decimal? PlannedHectares,
    DateOnly? PlannedSowingDate,
    DateOnly? ExpectedHarvestDate,
    decimal? ExpectedYieldKgPerHa = null);
