using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AgroNexo.Infrastructure.Repositories;

/// <summary>
/// Documentos del mes y lo esperado de los CUIT, sin filtro de tenant: los lee también el contador del equipo y el
/// acceso lo valida IFarmAccessService a través del campo.
/// </summary>
public class TaxDocumentRepository : ITaxDocumentRepository
{
    private readonly AgroNexoDbContext _context;

    public TaxDocumentRepository(AgroNexoDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<DocumentChecklistItem>> GetChecklistAsync(Guid taxEntityId, CancellationToken cancellationToken = default)
    {
        return await _context.DocumentChecklistItems
            .Where(i => i.TaxEntityId == taxEntityId)
            .OrderBy(i => i.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<DocumentChecklistItem?> GetChecklistItemAsync(Guid taxEntityId, Guid itemId, CancellationToken cancellationToken = default)
    {
        return await _context.DocumentChecklistItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.TaxEntityId == taxEntityId, cancellationToken);
    }

    public async Task AddChecklistItemAsync(DocumentChecklistItem item, CancellationToken cancellationToken = default)
    {
        await _context.DocumentChecklistItems.AddAsync(item, cancellationToken);
    }

    public async Task<IReadOnlyList<TaxDocument>> GetDocumentsAsync(Guid taxEntityId, DateOnly period, CancellationToken cancellationToken = default)
    {
        return await _context.TaxDocuments
            .Where(d => d.TaxEntityId == taxEntityId && d.Period == period)
            .OrderByDescending(d => d.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<TaxDocument?> GetDocumentAsync(Guid taxEntityId, Guid documentId, CancellationToken cancellationToken = default)
    {
        return await _context.TaxDocuments
            .FirstOrDefaultAsync(d => d.Id == documentId && d.TaxEntityId == taxEntityId, cancellationToken);
    }

    public async Task AddDocumentAsync(TaxDocument document, CancellationToken cancellationToken = default)
    {
        await _context.TaxDocuments.AddAsync(document, cancellationToken);
    }

    public void RemoveDocument(TaxDocument document)
    {
        _context.TaxDocuments.Remove(document);
    }

    public async Task<IReadOnlyList<DocumentChecklistItem>> GetChecklistsAsync(IReadOnlyCollection<Guid> taxEntityIds, CancellationToken cancellationToken = default)
    {
        if (taxEntityIds.Count == 0) return new List<DocumentChecklistItem>();
        return await _context.DocumentChecklistItems
            .Where(i => taxEntityIds.Contains(i.TaxEntityId))
            .OrderBy(i => i.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TaxDocument>> GetDocumentsAsync(IReadOnlyCollection<Guid> taxEntityIds, DateOnly period, CancellationToken cancellationToken = default)
    {
        if (taxEntityIds.Count == 0) return new List<TaxDocument>();
        return await _context.TaxDocuments
            .Where(d => taxEntityIds.Contains(d.TaxEntityId) && d.Period == period)
            .ToListAsync(cancellationToken);
    }

    public async Task<MonthlyClose?> GetCloseAsync(Guid taxEntityId, DateOnly period, CancellationToken cancellationToken = default)
    {
        return await _context.MonthlyCloses
            .FirstOrDefaultAsync(c => c.TaxEntityId == taxEntityId && c.Period == period, cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, MonthlyClose>> GetClosesAsync(IReadOnlyCollection<Guid> taxEntityIds, DateOnly period, CancellationToken cancellationToken = default)
    {
        if (taxEntityIds.Count == 0) return new Dictionary<Guid, MonthlyClose>();
        return await _context.MonthlyCloses
            .Where(c => taxEntityIds.Contains(c.TaxEntityId) && c.Period == period)
            .ToDictionaryAsync(c => c.TaxEntityId, cancellationToken);
    }

    public async Task AddCloseAsync(MonthlyClose close, CancellationToken cancellationToken = default)
    {
        await _context.MonthlyCloses.AddAsync(close, cancellationToken);
    }

    public async Task<bool> CampaignBelongsToFarmAsync(Guid farmId, Guid campaignId, CancellationToken cancellationToken = default)
    {
        return await _context.Campaigns.IgnoreQueryFilters()
            .AnyAsync(c => c.Id == campaignId && c.FarmId == farmId, cancellationToken);
    }

    public async Task<bool> LotBelongsToFarmAsync(Guid farmId, Guid lotId, CancellationToken cancellationToken = default)
    {
        return await _context.Lots.IgnoreQueryFilters()
            .AnyAsync(l => l.Id == lotId && l.FarmId == farmId, cancellationToken);
    }
}
