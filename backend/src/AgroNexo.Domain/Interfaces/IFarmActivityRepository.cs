using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Domain.Interfaces;

/// <summary>
/// Quién lista las actividades: define qué tareas privadas puede ver (las propias, las que tiene asignadas o todas si es
/// el productor dueño).
/// </summary>
public sealed record ActivityViewer(bool IsOwner, Guid? ProfessionalId, Guid? MemberId);

/// <summary>
/// Filtros de la lista de actividades y órdenes. <see cref="From"/> y <see cref="To"/> miran la fecha planificada o, sin
/// ella, la fecha de la actividad (para la agenda).
/// </summary>
public sealed record FarmActivityQuery(
    Guid? CampaignId = null,
    Guid? LotId = null,
    FarmActivityStatus? Status = null,
    FarmActivityType? Type = null,
    Guid? AssigneeMemberId = null,
    DateOnly? From = null,
    DateOnly? To = null);

/// <summary>
/// Actividades de un campo. El acceso al campo lo valida la capa de aplicación; acá solo se filtra por campo y por la
/// visibilidad de las tareas privadas. Las entidades quedan trackeadas: los cambios se guardan con la unidad de trabajo.
/// </summary>
public interface IFarmActivityRepository
{
    /// <summary>La actividad con sus insumos.</summary>
    Task<FarmActivity?> GetByIdAsync(Guid farmId, Guid activityId, CancellationToken cancellationToken = default);

    /// <summary>La actividad con sus insumos y su historial de estados.</summary>
    Task<FarmActivity?> GetDetailAsync(Guid farmId, Guid activityId, CancellationToken cancellationToken = default);

    /// <summary>Por id, sin saber el campo (para el link del contratista), con sus insumos.</summary>
    Task<FarmActivity?> GetForShareLinkAsync(Guid activityId, CancellationToken cancellationToken = default);

    /// <summary>Página de actividades que el que mira puede ver, de la más reciente a la más vieja.</summary>
    Task<(IReadOnlyList<FarmActivity> Items, int TotalCount)> GetPagedAsync(
        Guid farmId,
        FarmActivityQuery query,
        ActivityViewer viewer,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default);

    /// <summary>Labores de campo con lote de una campaña (para el avance de labores).</summary>
    Task<IReadOnlyList<FarmActivity>> GetFieldLaborsAsync(Guid farmId, Guid campaignId, CancellationToken cancellationToken = default);

    /// <summary>Actividades visibles creadas o finalizadas desde una fecha (para el resumen semanal).</summary>
    Task<IReadOnlyList<FarmActivity>> GetTouchedSinceAsync(Guid farmId, DateTime sinceUtc, ActivityViewer viewer, CancellationToken cancellationToken = default);

    /// <summary>Actividades visibles sin finalizar (Pendiente, Inicio o En proceso), opcionalmente de una campaña.</summary>
    Task<int> CountOpenAsync(Guid farmId, Guid? campaignId, ActivityViewer viewer, CancellationToken cancellationToken = default);

    Task<bool> AnyInCampaignAsync(Guid campaignId, CancellationToken cancellationToken = default);

    Task AddAsync(FarmActivity activity, CancellationToken cancellationToken = default);
    void Remove(FarmActivity activity);
}
