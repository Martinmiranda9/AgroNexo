using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Avance que marca el contratista desde el link: "Empecé" (En proceso, con las hectáreas que lleva) o "Terminé"
/// (Finalizado, con las hectáreas, la fecha y la dosis aplicada de cada insumo).
/// </summary>
public class PublicWorkOrderProgressRequest
{
    [Required(ErrorMessage = "El estado es obligatorio.")]
    public FarmActivityStatus? Status { get; set; }

    [Range(0.01, 1_000_000, ErrorMessage = "Las hectáreas tienen que ser mayores a cero.")]
    public decimal? Hectares { get; set; }

    /// <summary>Al terminar: cuándo se hizo. Sin dato, hoy.</summary>
    public DateOnly? ExecutedOn { get; set; }

    [MaxLength(500, ErrorMessage = "La nota no puede superar los 500 caracteres.")]
    public string? Note { get; set; }

    [MaxLength(20, ErrorMessage = "Una orden puede tener hasta 20 insumos.")]
    public List<AppliedInputRequest> AppliedInputs { get; set; } = new();
}
