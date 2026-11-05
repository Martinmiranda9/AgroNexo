using AgroNexo.Domain.Enums;

namespace AgroNexo.Domain.ValueObjects;

/// <summary>
/// Insumo recomendado en una orden: producto (texto libre), tipo y dosis con su unidad.
/// </summary>
public sealed record FarmInputPlan(string ProductName, FarmInputType Type, decimal Dose, InputDoseUnit DoseUnit);
