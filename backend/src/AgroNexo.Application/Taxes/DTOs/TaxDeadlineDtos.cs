using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>Alta o corrección de la plantilla de un vencimiento del CUIT.</summary>
public class TaxDeadlineTemplateRequest
{
    [Required(ErrorMessage = "El tipo de vencimiento es obligatorio.")]
    public TaxDeadlineKind? Kind { get; set; }

    /// <summary>Nombre propio; obligatorio cuando el tipo es "Otro".</summary>
    [MaxLength(100, ErrorMessage = "El nombre no puede superar los 100 caracteres.")]
    public string? Title { get; set; }

    [Required(ErrorMessage = "La repetición es obligatoria.")]
    public TaxDeadlineRecurrence? Recurrence { get; set; }

    /// <summary>Día del mes, para los mensuales y anuales.</summary>
    [Range(1, 31, ErrorMessage = "El día del mes va de 1 a 31.")]
    public int? DayOfMonth { get; set; }

    /// <summary>Mes, para los anuales.</summary>
    [Range(1, 12, ErrorMessage = "El mes va de 1 a 12.")]
    public int? Month { get; set; }

    /// <summary>Fecha, para los de una sola vez.</summary>
    public DateOnly? OnceDate { get; set; }

    /// <summary>Con cuántos días de anticipación se avisa; si no viene, 7.</summary>
    [Range(0, 60, ErrorMessage = "El aviso va de 0 a 60 días antes.")]
    public int? NoticeDays { get; set; }
}

public class TaxDeadlineTemplateResponse
{
    public Guid Id { get; set; }
    public TaxDeadlineKind Kind { get; set; }
    public string? Title { get; set; }
    public TaxDeadlineRecurrence Recurrence { get; set; }
    public int? DayOfMonth { get; set; }
    public int? Month { get; set; }
    public DateOnly? OnceDate { get; set; }
    public int NoticeDays { get; set; }
}

/// <summary>Un vencimiento del CUIT, con lo que hace falta para avisar: si ya venció o si está por vencer.</summary>
public class TaxDeadlineResponse
{
    public Guid Id { get; set; }
    public Guid TemplateId { get; set; }
    public Guid TaxEntityId { get; set; }
    public TaxDeadlineKind Kind { get; set; }
    public string? Title { get; set; }
    public DateOnly DueOn { get; set; }
    public TaxDeadlineStatus Status { get; set; }

    /// <summary>Días que faltan; negativo si ya pasó.</summary>
    public int DaysUntilDue { get; set; }

    /// <summary>Pendiente y con la fecha pasada.</summary>
    public bool IsOverdue { get; set; }

    /// <summary>Pendiente y dentro de los días de aviso.</summary>
    public bool IsDueSoon { get; set; }
}

public class UpdateTaxDeadlineStatusRequest
{
    [Required(ErrorMessage = "El estado es obligatorio.")]
    public TaxDeadlineStatus? Status { get; set; }
}

/// <summary>Rango de fechas del listado; sin él, desde el primer día de este mes hasta 90 días adelante.</summary>
public class TaxDeadlineFilterRequest
{
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}
