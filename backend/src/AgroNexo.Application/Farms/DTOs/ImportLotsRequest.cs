using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Alta de varios lotes de una vez (por ejemplo, los polígonos de un KMZ/KML que se leyó en el navegador). Se crean
/// todos o ninguno; cada uno con el nombre y las hectáreas que confirmó quien importa.
/// </summary>
public class ImportLotsRequest
{
    public const int MaxLots = 200;

    [Required(ErrorMessage = "Elegí al menos un lote para importar.")]
    [MinLength(1, ErrorMessage = "Elegí al menos un lote para importar.")]
    [MaxLength(MaxLots, ErrorMessage = "Se pueden importar hasta 200 lotes por vez.")]
    public List<LotRequest> Lots { get; set; } = new();
}
