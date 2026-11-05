using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>Etiquetas que quedan en un lote: reemplazan a las que tenía (vacía, se las saca todas).</summary>
public class SetLotTagsRequest
{
    [Required(ErrorMessage = "Mandá la lista de etiquetas del lote.")]
    public List<Guid> TagIds { get; set; } = new();
}
