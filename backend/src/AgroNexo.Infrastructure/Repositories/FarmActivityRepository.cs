using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Interfaces;
using AgroNexo.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AgroNexo.Infrastructure.Repositories;

/// <summary>
/// Actividades del campo, sin filtro de tenant (ver <see cref="CampaignRepository"/>). Las tareas privadas se filtran
/// según quién mira.
/// </summary>
public class FarmActivityRepository : IFarmActivityRepository
{
    private readonly AgroNexoDbContext _context;

    public FarmActivityRepository(AgroNexoDbContext context)
    {
        _context = context;
    }

    public async Task<FarmActivity?> GetByIdAsync(Guid farmId, Guid activityId, CancellationToken cancellationToken = default)
    {
        return await _context.FarmActivities
            .Include(a => a.Inputs)
            .FirstOrDefaultAsync(a => a.Id == activityId && a.FarmId == farmId, cancellationToken);
    }

    public async Task<FarmActivity?> GetDetailAsync(Guid farmId, Guid activityId, CancellationToken cancellationToken = default)
    {
        return await _context.FarmActivities
            .Include(a => a.Inputs)
            .Include(a => a.StatusChanges)
            .AsSplitQuery()
            .FirstOrDefaultAsync(a => a.Id == activityId && a.FarmId == farmId, cancellationToken);
    }

    public async Task<FarmActivity?> GetForShareLinkAsync(Guid activityId, CancellationToken cancellationToken = default)
    {
        return await _context.FarmActivities
            .Include(a => a.Inputs)
            .FirstOrDefaultAsync(a => a.Id == activityId, cancellationToken);
    }

    public async Task<(IReadOnlyList<FarmActivity> Items, int TotalCount)> GetPagedAsync(
        Guid farmId,
        FarmActivityQuery filter,
        ActivityViewer viewer,
        int pageNumber,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = Visible(farmId, viewer);
        if (filter.CampaignId.HasValue) query = query.Where(a => a.CampaignId == filter.CampaignId);
        if (filter.LotId.HasValue) query = query.Where(a => a.LotId == filter.LotId);
        if (filter.Status.HasValue) query = query.Where(a => a.Status == filter.Status);
        if (filter.Type.HasValue) query = query.Where(a => a.Type == filter.Type);
        if (filter.AssigneeMemberId.HasValue) query = query.Where(a => a.AssigneeMemberId == filter.AssigneeMemberId);
        if (filter.From.HasValue) query = query.Where(a => (a.PlannedDate ?? a.Date) >= filter.From);
        if (filter.To.HasValue) query = query.Where(a => (a.PlannedDate ?? a.Date) <= filter.To);

        var total = await query.CountAsync(cancellationToken);
        var items = await query
            .Include(a => a.Inputs)
            .OrderByDescending(a => a.Date)
            .ThenByDescending(a => a.CreatedAt)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return (items, total);
    }

    public async Task<IReadOnlyList<FarmActivity>> GetFieldLaborsAsync(Guid farmId, Guid campaignId, CancellationToken cancellationToken = default)
    {
        var laborTypes = new[]
        {
            FarmActivityType.Sowing, FarmActivityType.Spraying, FarmActivityType.Fertilization,
            FarmActivityType.Harvest, FarmActivityType.Tillage
        };

        return await _context.FarmActivities
            .AsNoTracking()
            .Where(a => a.FarmId == farmId && a.CampaignId == campaignId && a.LotId != null && laborTypes.Contains(a.Type))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<FarmActivity>> GetTouchedSinceAsync(Guid farmId, DateTime sinceUtc, ActivityViewer viewer, CancellationToken cancellationToken = default)
    {
        return await Visible(farmId, viewer)
            .Where(a => a.CreatedAt >= sinceUtc || (a.CompletedAt != null && a.CompletedAt >= sinceUtc))
            .OrderByDescending(a => a.CompletedAt ?? a.CreatedAt)
            .ToListAsync(cancellationToken);
    }

    public async Task<int> CountOpenAsync(Guid farmId, Guid? campaignId, ActivityViewer viewer, CancellationToken cancellationToken = default)
    {
        return await Visible(farmId, viewer).CountAsync(
            a => a.Status != FarmActivityStatus.Completed && (campaignId == null || a.CampaignId == campaignId),
            cancellationToken);
    }

    public async Task<bool> AnyInCampaignAsync(Guid campaignId, CancellationToken cancellationToken = default)
    {
        return await _context.FarmActivities.AnyAsync(a => a.CampaignId == campaignId, cancellationToken);
    }

    public async Task AddAsync(FarmActivity activity, CancellationToken cancellationToken = default)
    {
        await _context.FarmActivities.AddAsync(activity, cancellationToken);
    }

    public void Remove(FarmActivity activity)
    {
        _context.FarmActivities.Remove(activity);
    }

    /// <summary>Lo del campo que el que mira puede ver: todo menos las tareas privadas ajenas (ver <see cref="FarmActivity.IsVisibleTo"/>).</summary>
    private IQueryable<FarmActivity> Visible(Guid farmId, ActivityViewer viewer)
    {
        var query = _context.FarmActivities.AsNoTracking().Where(a => a.FarmId == farmId);
        if (viewer.IsOwner)
            return query;

        return query.Where(a => a.Visibility == FarmActivityVisibility.General
            || (viewer.ProfessionalId != null && a.AuthorProfessionalId == viewer.ProfessionalId)
            || (viewer.MemberId != null && a.AssigneeMemberId == viewer.MemberId));
    }
}
