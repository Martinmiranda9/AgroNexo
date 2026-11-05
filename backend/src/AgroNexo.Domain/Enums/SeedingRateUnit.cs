namespace AgroNexo.Domain.Enums;

/// <summary>
/// Unidad de la densidad de siembra planificada: cada cultivo se mide distinto (soja en semillas/m², trigo en kg/ha,
/// maíz en plantas/ha).
/// </summary>
public enum SeedingRateUnit
{
    SeedsPerSquareMeter = 0,
    KilogramsPerHectare = 1,
    PlantsPerHectare = 2
}
