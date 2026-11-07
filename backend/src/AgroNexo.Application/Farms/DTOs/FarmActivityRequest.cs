using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Alta o corrección de una actividad, orden o tarea del campo. Sin campaña, se asigna la que contiene la fecha (si hay
/// una). Con responsable, fecha planificada o insumos es una orden; con el tipo Tarea, una tarea del equipo. Al corregir,
/// el estado no cambia (va por su propio endpoint).
/// </summary>
public class FarmActivityRequest
{
    [Required(ErrorMessage = "El tipo de actividad es obligatorio.")]
    public FarmActivityType? Type { get; set; }

    [Required(ErrorMessage = "Contá en pocas palabras qué se hizo.")]
    [MaxLength(120, ErrorMessage = "El título no puede superar los 120 caracteres.")]
    public string Title { get; set; } = string.Empty;

    [MaxLength(500, ErrorMessage = "Las notas no pueden superar los 500 caracteres.")]
    public string? Notes { get; set; }

    [Required(ErrorMessage = "La fecha es obligatoria.")]
    public DateOnly? Date { get; set; }

    public FarmActivityStatus Status { get; set; } = FarmActivityStatus.Started;

    /// <summary>Opcional: sin dato, una labor finalizada cuenta el lote entero.</summary>
    [Range(0.01, 1_000_000, ErrorMessage = "Las hectáreas trabajadas tienen que ser mayores a cero.")]
    public decimal? HectaresWorked { get; set; }

    public Guid? LotId { get; set; }
    public Guid? CampaignId { get; set; }

    /// <summary>Responsable del equipo (id de la participación en el campo).</summary>
    public Guid? AssigneeMemberId { get; set; }

    /// <summary>Responsable de afuera del equipo, escrito a mano (por ejemplo un contratista).</summary>
    [MaxLength(120, ErrorMessage = "El responsable no puede superar los 120 caracteres.")]
    public string? AssigneeName { get; set; }

    /// <summary>Para cuándo está planificada la orden, o cuándo vence la tarea.</summary>
    public DateOnly? PlannedDate { get; set; }

    /// <summary>Solo una tarea puede ser privada.</summary>
    public FarmActivityVisibility Visibility { get; set; } = FarmActivityVisibility.General;

    [MaxLength(20, ErrorMessage = "Una orden puede tener hasta 20 insumos.")]
    public List<FarmActivityInputRequest> Inputs { get; set; } = new();
}

/// <summary>
/// Insumo recomendado de una orden: producto en texto libre, tipo y dosis con su unidad.
/// </summary>
public class FarmActivityInputRequest
{
    [Required(ErrorMessage = "Escribí el producto.")]
    [MaxLength(120, ErrorMessage = "El producto no puede superar los 120 caracteres.")]
    public string ProductName { get; set; } = string.Empty;

    [Required(ErrorMessage = "El tipo de insumo es obligatorio.")]
    public FarmInputType? Type { get; set; }

    [Required(ErrorMessage = "La dosis es obligatoria.")]
    [Range(0.0001, 1_000_000, ErrorMessage = "La dosis tiene que ser mayor a cero.")]
    public decimal? Dose { get; set; }

    [Required(ErrorMessage = "La unidad de la dosis es obligatoria.")]
    public InputDoseUnit? DoseUnit { get; set; }
}
