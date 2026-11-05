using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Copia de una orden para otro lote: mismo tipo, título, responsable e insumos; queda Pendiente y sin lo ejecutado.
/// </summary>
public class DuplicateFarmActivityRequest
{
    [Required(ErrorMessage = "Elegí el lote.")]
    public Guid? LotId { get; set; }

    /// <summary>Opcional: sin dato, la misma fecha planificada que la original.</summary>
    public DateOnly? PlannedDate { get; set; }
}
