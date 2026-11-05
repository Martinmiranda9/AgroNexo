using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Filtros y paginación de la lista de actividades, órdenes y tareas del campo. <see cref="From"/> y <see cref="To"/>
/// miran la fecha planificada (o, sin ella, la de la actividad), para la agenda.
/// </summary>
public class FarmActivityFilterRequest
{
    public Guid? CampaignId { get; set; }
    public Guid? LotId { get; set; }
    public FarmActivityStatus? Status { get; set; }
    public FarmActivityType? Type { get; set; }

    /// <summary>Responsable del equipo (id de la participación en el campo).</summary>
    public Guid? AssigneeMemberId { get; set; }

    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "La página tiene que ser 1 o más.")]
    public int PageNumber { get; set; } = 1;

    [Range(1, 50, ErrorMessage = "El tamaño de página va de 1 a 50.")]
    public int PageSize { get; set; } = 20;
}
