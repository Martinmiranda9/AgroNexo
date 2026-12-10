using AgroNexo.Domain.Entities;

namespace AgroNexo.Domain.Interfaces;

/// <summary>
/// Documentos del mes de los CUIT y lo que se espera recibir cada mes. Las entidades quedan trackeadas: los cambios se
/// guardan con la unidad de trabajo.
/// </summary>
public interface ITaxDocumentRepository
{
    /// <summary>Todo lo que se esperó alguna vez del CUIT (también lo que ya se sacó), por fecha de alta.</summary>
    Task<IReadOnlyList<DocumentChecklistItem>> GetChecklistAsync(Guid taxEntityId, CancellationToken cancellationToken = default);

    Task<DocumentChecklistItem?> GetChecklistItemAsync(Guid taxEntityId, Guid itemId, CancellationToken cancellationToken = default);

    Task AddChecklistItemAsync(DocumentChecklistItem item, CancellationToken cancellationToken = default);

    /// <summary>Los documentos del CUIT de un mes (primer día), los más nuevos primero.</summary>
    Task<IReadOnlyList<TaxDocument>> GetDocumentsAsync(Guid taxEntityId, DateOnly period, CancellationToken cancellationToken = default);

    Task<TaxDocument?> GetDocumentAsync(Guid taxEntityId, Guid documentId, CancellationToken cancellationToken = default);

    Task AddDocumentAsync(TaxDocument document, CancellationToken cancellationToken = default);

    void RemoveDocument(TaxDocument document);

    /// <summary>Lo esperado alguna vez de varios CUIT (para la cartera del contador).</summary>
    Task<IReadOnlyList<DocumentChecklistItem>> GetChecklistsAsync(IReadOnlyCollection<Guid> taxEntityIds, CancellationToken cancellationToken = default);

    /// <summary>Los documentos de varios CUIT en un mes (primer día).</summary>
    Task<IReadOnlyList<TaxDocument>> GetDocumentsAsync(IReadOnlyCollection<Guid> taxEntityIds, DateOnly period, CancellationToken cancellationToken = default);

    /// <summary>El cierre del mes del CUIT; <c>null</c> si nunca se tocó (pendiente).</summary>
    Task<MonthlyClose?> GetCloseAsync(Guid taxEntityId, DateOnly period, CancellationToken cancellationToken = default);

    /// <summary>Los cierres de un mes de varios CUIT, por CUIT; los que nunca se tocaron no vienen.</summary>
    Task<IReadOnlyDictionary<Guid, MonthlyClose>> GetClosesAsync(IReadOnlyCollection<Guid> taxEntityIds, DateOnly period, CancellationToken cancellationToken = default);

    Task AddCloseAsync(MonthlyClose close, CancellationToken cancellationToken = default);

    /// <summary>Si la campaña es del campo (sin filtro de tenant: también la usa el contador).</summary>
    Task<bool> CampaignBelongsToFarmAsync(Guid farmId, Guid campaignId, CancellationToken cancellationToken = default);

    /// <summary>Si el lote es del campo (sin filtro de tenant: también lo usa el contador).</summary>
    Task<bool> LotBelongsToFarmAsync(Guid farmId, Guid lotId, CancellationToken cancellationToken = default);
}
