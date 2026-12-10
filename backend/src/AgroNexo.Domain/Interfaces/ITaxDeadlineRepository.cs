using AgroNexo.Domain.Entities;

namespace AgroNexo.Domain.Interfaces;

/// <summary>
/// Plantillas de vencimientos de los CUIT y los vencimientos que generan. Las entidades quedan trackeadas: los cambios
/// se guardan con la unidad de trabajo.
/// </summary>
public interface ITaxDeadlineRepository
{
    /// <summary>Plantillas activas de esos CUIT.</summary>
    Task<IReadOnlyList<TaxDeadlineTemplate>> GetActiveTemplatesAsync(
        IReadOnlyCollection<Guid> taxEntityIds, CancellationToken cancellationToken = default);

    Task<TaxDeadlineTemplate?> GetTemplateAsync(Guid taxEntityId, Guid templateId, CancellationToken cancellationToken = default);

    Task AddTemplateAsync(TaxDeadlineTemplate template, CancellationToken cancellationToken = default);

    /// <summary>
    /// Vencimientos de esos CUIT con fecha entre dos días (incluidos) más los pendientes ya vencidos, por fecha.
    /// </summary>
    Task<IReadOnlyList<TaxDeadline>> GetDeadlinesAsync(
        IReadOnlyCollection<Guid> taxEntityIds, DateOnly from, DateOnly to, CancellationToken cancellationToken = default);

    Task<TaxDeadline?> GetDeadlineAsync(Guid taxEntityId, Guid deadlineId, CancellationToken cancellationToken = default);

    /// <summary>Las fechas que cada plantilla ya tiene generadas desde un día.</summary>
    Task<ILookup<Guid, DateOnly>> GetGeneratedDatesAsync(
        IReadOnlyCollection<Guid> templateIds, DateOnly from, CancellationToken cancellationToken = default);

    Task AddDeadlinesAsync(IEnumerable<TaxDeadline> deadlines, CancellationToken cancellationToken = default);

    /// <summary>Borra los vencimientos pendientes de la plantilla con fecha desde un día.</summary>
    Task RemovePendingFromAsync(Guid templateId, DateOnly from, CancellationToken cancellationToken = default);
}
