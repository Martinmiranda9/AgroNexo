using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.Services;

/// <summary>
/// Rotación que se sugiere al usar una campaña como base de la siguiente: la soja pasa a maíz y el maíz a soja; el resto
/// repite. Es solo una sugerencia: cada lote se puede cambiar antes de confirmar.
/// </summary>
public static class CropRotation
{
    public static CropType Next(CropType crop) => crop switch
    {
        CropType.Soybean => CropType.Corn,
        CropType.Corn => CropType.Soybean,
        _ => crop
    };
}
