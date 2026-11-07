using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Unificación de dos o más lotes vecinos en uno nuevo. La forma la calcula el backend (la unión de las formas); las
/// hectáreas las declara quien unifica (la pantalla propone la suma).
/// </summary>
public class MergeLotsRequest
{
    [Required(ErrorMessage = "Elegí los lotes que querés unificar.")]
    [MinLength(2, ErrorMessage = "Elegí al menos 2 lotes para unificar.")]
    public List<Guid> LotIds { get; set; } = new();

    [Required(ErrorMessage = "El nombre del lote es obligatorio.")]
    [MaxLength(100, ErrorMessage = "El nombre del lote no puede superar los 100 caracteres.")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Cargá las hectáreas del lote.")]
    [Range(0.01, 1_000_000, ErrorMessage = "Las hectáreas del lote tienen que ser mayores a cero.")]
    public decimal? Hectares { get; set; }
}
