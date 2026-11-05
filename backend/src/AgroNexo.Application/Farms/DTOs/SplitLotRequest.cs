using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// División de un lote en dos lotes nuevos: el nombre, las hectáreas declaradas y, si el lote estaba dibujado, la forma
/// de cada parte (la calcula el mapa a partir de la línea de corte).
/// </summary>
public class SplitLotRequest
{
    [Required(ErrorMessage = "Cargá las dos partes del lote.")]
    [MinLength(2, ErrorMessage = "Un lote se divide en dos lotes nuevos.")]
    [MaxLength(2, ErrorMessage = "Un lote se divide en dos lotes nuevos.")]
    public List<LotRequest> Parts { get; set; } = new();
}
