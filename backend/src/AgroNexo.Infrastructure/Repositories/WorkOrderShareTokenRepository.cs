using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AgroNexo.Infrastructure.Repositories;

/// <summary>
/// Links de las órdenes, sin filtro de tenant: el contratista los abre sin sesión.
/// </summary>
public class WorkOrderShareTokenRepository : IWorkOrderShareTokenRepository
{
    private readonly AgroNexoDbContext _context;

    public WorkOrderShareTokenRepository(AgroNexoDbContext context)
    {
        _context = context;
    }

    public async Task<WorkOrderShareToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default)
    {
        return await _context.WorkOrderShareTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash, cancellationToken);
    }

    public async Task<IReadOnlyList<WorkOrderShareToken>> GetUnrevokedByActivityAsync(Guid activityId, CancellationToken cancellationToken = default)
    {
        return await _context.WorkOrderShareTokens
            .Where(t => t.ActivityId == activityId && t.RevokedAt == null)
            .ToListAsync(cancellationToken);
    }

    public async Task AddAsync(WorkOrderShareToken token, CancellationToken cancellationToken = default)
    {
        await _context.WorkOrderShareTokens.AddAsync(token, cancellationToken);
    }
}
