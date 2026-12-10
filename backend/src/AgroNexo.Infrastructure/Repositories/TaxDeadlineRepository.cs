using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AgroNexo.Infrastructure.Repositories;

/// <summary>
/// Vencimientos de los CUIT, sin filtro de tenant: los lee también el contador del equipo y el acceso lo valida
/// IFarmAccessService a través del campo.
/// </summary>
public class TaxDeadlineRepository : ITaxDeadlineRepository
{
    private readonly AgroNexoDbContext _context;

    public TaxDeadlineRepository(AgroNexoDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<TaxDeadlineTemplate>> GetActiveTemplatesAsync(
        IReadOnlyCollection<Guid> taxEntityIds, CancellationToken cancellationToken = default)
    {
        if (taxEntityIds.Count == 0)
            return new List<TaxDeadlineTemplate>();

        return await _context.TaxDeadlineTemplates
            .Where(t => t.IsActive && taxEntityIds.Contains(t.TaxEntityId))
            .OrderBy(t => t.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<TaxDeadlineTemplate?> GetTemplateAsync(Guid taxEntityId, Guid templateId, CancellationToken cancellationToken = default)
    {
        return await _context.TaxDeadlineTemplates
            .FirstOrDefaultAsync(t => t.Id == templateId && t.TaxEntityId == taxEntityId && t.IsActive, cancellationToken);
    }

    public async Task AddTemplateAsync(TaxDeadlineTemplate template, CancellationToken cancellationToken = default)
    {
        await _context.TaxDeadlineTemplates.AddAsync(template, cancellationToken);
    }

    public async Task<IReadOnlyList<TaxDeadline>> GetDeadlinesAsync(
        IReadOnlyCollection<Guid> taxEntityIds, DateOnly from, DateOnly to, CancellationToken cancellationToken = default)
    {
        if (taxEntityIds.Count == 0)
            return new List<TaxDeadline>();

        return await _context.TaxDeadlines
            .Where(d => taxEntityIds.Contains(d.TaxEntityId)
                && d.DueOn <= to
                && (d.DueOn >= from || d.Status == TaxDeadlineStatus.Pending))
            .OrderBy(d => d.DueOn)
            .ThenBy(d => d.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<TaxDeadline?> GetDeadlineAsync(Guid taxEntityId, Guid deadlineId, CancellationToken cancellationToken = default)
    {
        return await _context.TaxDeadlines
            .FirstOrDefaultAsync(d => d.Id == deadlineId && d.TaxEntityId == taxEntityId, cancellationToken);
    }

    public async Task<ILookup<Guid, DateOnly>> GetGeneratedDatesAsync(
        IReadOnlyCollection<Guid> templateIds, DateOnly from, CancellationToken cancellationToken = default)
    {
        if (templateIds.Count == 0)
            return Array.Empty<(Guid, DateOnly)>().ToLookup(x => x.Item1, x => x.Item2);

        var rows = await _context.TaxDeadlines
            .Where(d => templateIds.Contains(d.TemplateId) && d.DueOn >= from)
            .Select(d => new { d.TemplateId, d.DueOn })
            .ToListAsync(cancellationToken);

        return rows.ToLookup(r => r.TemplateId, r => r.DueOn);
    }

    public async Task AddDeadlinesAsync(IEnumerable<TaxDeadline> deadlines, CancellationToken cancellationToken = default)
    {
        await _context.TaxDeadlines.AddRangeAsync(deadlines, cancellationToken);
    }

    public async Task RemovePendingFromAsync(Guid templateId, DateOnly from, CancellationToken cancellationToken = default)
    {
        var pending = await _context.TaxDeadlines
            .Where(d => d.TemplateId == templateId && d.Status == TaxDeadlineStatus.Pending && d.DueOn >= from)
            .ToListAsync(cancellationToken);
        _context.TaxDeadlines.RemoveRange(pending);
    }
}
