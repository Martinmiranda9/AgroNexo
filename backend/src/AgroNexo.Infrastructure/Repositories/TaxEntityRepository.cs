using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AgroNexo.Infrastructure.Repositories;

/// <summary>
/// CUIT de los productores, sin filtro de tenant (como los lotes): los lee también el contador del equipo y el acceso al
/// campo lo valida IFarmAccessService.
/// </summary>
public class TaxEntityRepository : ITaxEntityRepository
{
    private readonly AgroNexoDbContext _context;

    public TaxEntityRepository(AgroNexoDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<FarmTaxEntity>> GetFarmLinksAsync(Guid farmId, CancellationToken cancellationToken = default)
    {
        return await _context.FarmTaxEntities
            .Include(l => l.TaxEntity)
            .Where(l => l.FarmId == farmId)
            .OrderByDescending(l => l.SharePercent)
            .ThenBy(l => l.TaxEntity!.LegalName)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<FarmTaxEntity>> GetFarmLinksAsync(IReadOnlyCollection<Guid> farmIds, CancellationToken cancellationToken = default)
    {
        if (farmIds.Count == 0) return new List<FarmTaxEntity>();
        return await _context.FarmTaxEntities
            .Include(l => l.TaxEntity)
            .Where(l => farmIds.Contains(l.FarmId))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, string>> GetProducerNamesAsync(IReadOnlyCollection<Guid> producerIds, CancellationToken cancellationToken = default)
    {
        if (producerIds.Count == 0) return new Dictionary<Guid, string>();
        var rows = await _context.Producers.IgnoreQueryFilters()
            .Where(p => producerIds.Contains(p.Id))
            .Select(p => new { p.Id, p.FirstName, p.LastName })
            .ToListAsync(cancellationToken);
        return rows.ToDictionary(r => r.Id, r => $"{r.FirstName} {r.LastName}".Trim());
    }

    public async Task<FarmTaxEntity?> GetFarmLinkAsync(Guid farmId, Guid taxEntityId, CancellationToken cancellationToken = default)
    {
        return await _context.FarmTaxEntities
            .Include(l => l.TaxEntity)
            .FirstOrDefaultAsync(l => l.FarmId == farmId && l.TaxEntityId == taxEntityId, cancellationToken);
    }

    public async Task<TaxEntity?> GetByCuitAsync(Guid producerId, string cuit, CancellationToken cancellationToken = default)
    {
        var digits = CuitRules.Normalize(cuit);
        return await _context.TaxEntities
            .FirstOrDefaultAsync(t => t.ProducerId == producerId && t.Cuit == digits, cancellationToken);
    }

    public async Task AddAsync(TaxEntity taxEntity, CancellationToken cancellationToken = default)
    {
        await _context.TaxEntities.AddAsync(taxEntity, cancellationToken);
    }

    public async Task AddFarmLinkAsync(FarmTaxEntity link, CancellationToken cancellationToken = default)
    {
        await _context.FarmTaxEntities.AddAsync(link, cancellationToken);
    }

    public void RemoveFarmLink(FarmTaxEntity link)
    {
        _context.FarmTaxEntities.Remove(link);
    }

    public async Task<IReadOnlyList<TaxStatusRecord>> GetStatusHistoryAsync(Guid taxEntityId, CancellationToken cancellationToken = default)
    {
        return await _context.TaxStatusRecords
            .Where(r => r.TaxEntityId == taxEntityId)
            .OrderByDescending(r => r.CheckedOn)
            .ThenByDescending(r => r.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, TaxStatusRecord>> GetLatestStatusesAsync(
        IReadOnlyCollection<Guid> taxEntityIds,
        CancellationToken cancellationToken = default)
    {
        if (taxEntityIds.Count == 0)
            return new Dictionary<Guid, TaxStatusRecord>();

        // Pocos CUIT por campo y pocas consultas por CUIT: se traen y se elige la vigente en memoria.
        var records = await _context.TaxStatusRecords
            .Where(r => taxEntityIds.Contains(r.TaxEntityId))
            .ToListAsync(cancellationToken);

        return records
            .GroupBy(r => r.TaxEntityId)
            .ToDictionary(
                g => g.Key,
                g => g.OrderByDescending(r => r.CheckedOn).ThenByDescending(r => r.CreatedAt).First());
    }

    public async Task AddStatusRecordAsync(TaxStatusRecord record, CancellationToken cancellationToken = default)
    {
        await _context.TaxStatusRecords.AddAsync(record, cancellationToken);
    }
}
