using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AgroNexo.Infrastructure.Repositories;

/// <summary>
/// Etiquetas de los lotes, sin filtro de tenant (como los lotes): las leen también los profesionales del equipo y el
/// acceso al campo lo valida IFarmAccessService.
/// </summary>
public class LotTagRepository : ILotTagRepository
{
    private readonly AgroNexoDbContext _context;

    public LotTagRepository(AgroNexoDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<LotTag>> GetByFarmAsync(Guid farmId, CancellationToken cancellationToken = default)
    {
        return await _context.LotTags
            .Where(t => t.FarmId == farmId)
            .OrderBy(t => t.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<LotTag?> GetByIdAsync(Guid farmId, Guid tagId, CancellationToken cancellationToken = default)
    {
        return await _context.LotTags.FirstOrDefaultAsync(t => t.Id == tagId && t.FarmId == farmId, cancellationToken);
    }

    public async Task<IReadOnlyList<LotTag>> GetByIdsAsync(Guid farmId, IReadOnlyCollection<Guid> tagIds, CancellationToken cancellationToken = default)
    {
        if (tagIds.Count == 0)
            return new List<LotTag>();

        return await _context.LotTags
            .Where(t => t.FarmId == farmId && tagIds.Contains(t.Id))
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> NameExistsAsync(Guid farmId, string name, Guid? excludeId = null, CancellationToken cancellationToken = default)
    {
        var normalized = name.Trim().ToLower();
        return await _context.LotTags.AnyAsync(
            t => t.FarmId == farmId && t.Name.ToLower() == normalized && (excludeId == null || t.Id != excludeId),
            cancellationToken);
    }

    public async Task AddAsync(LotTag tag, CancellationToken cancellationToken = default)
    {
        await _context.LotTags.AddAsync(tag, cancellationToken);
    }

    public void Remove(LotTag tag)
    {
        _context.LotTags.Remove(tag);
    }
}
