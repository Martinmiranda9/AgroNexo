using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Cierre de una orden con lo que realmente se hizo: fecha, hectáreas, la dosis aplicada de cada insumo y una nota. La
/// orden queda Finalizada.
/// </summary>
public class ExecuteFarmActivityRequest
{
    [Required(ErrorMessage = "La fecha en que se hizo es obligatoria.")]
    public DateOnly? ExecutedOn { get; set; }

    [Range(0.01, 1_000_000, ErrorMessage = "Las hectáreas tienen que ser mayores a cero.")]
    public decimal? ExecutedHectares { get; set; }

    [MaxLength(500, ErrorMessage = "La nota no puede superar los 500 caracteres.")]
    public string? Note { get; set; }

    [MaxLength(20, ErrorMessage = "Una orden puede tener hasta 20 insumos.")]
    public List<AppliedInputRequest> AppliedInputs { get; set; } = new();
}

/// <summary>
/// Dosis que realmente se aplicó de un insumo de la orden, en la misma unidad que la recomendada.
/// </summary>
public class AppliedInputRequest
{
    [Required(ErrorMessage = "El insumo es obligatorio.")]
    public Guid? InputId { get; set; }

    [Required(ErrorMessage = "La dosis aplicada es obligatoria.")]
    [Range(0.0001, 1_000_000, ErrorMessage = "La dosis tiene que ser mayor a cero.")]
    public decimal? AppliedDose { get; set; }
}
