namespace AgroNexo.Domain.ValueObjects;

/// <summary>
/// Cosecha de un cultivo en un lote: hectáreas cosechadas, producción total en kg, humedad (opcional) y fecha.
/// </summary>
public sealed record HarvestRecord(decimal Hectares, decimal TotalYieldKg, decimal? MoisturePercent, DateOnly HarvestedOn);
