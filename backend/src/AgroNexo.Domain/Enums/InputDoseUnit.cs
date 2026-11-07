namespace AgroNexo.Domain.Enums;

/// <summary>
/// Unidad de la dosis de un insumo: l/ha, kg/ha, cc/ha o semillas/m².
/// </summary>
public enum InputDoseUnit
{
    LitersPerHectare = 0,
    KilogramsPerHectare = 1,
    CubicCentimetersPerHectare = 2,
    SeedsPerSquareMeter = 3
}
