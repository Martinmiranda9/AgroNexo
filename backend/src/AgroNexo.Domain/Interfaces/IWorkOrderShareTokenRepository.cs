using AgroNexo.Domain.Entities;

namespace AgroNexo.Domain.Interfaces;

/// <summary>
/// Links de las órdenes para los contratistas. Sin filtro de tenant: el link se abre sin sesión.
/// </summary>
public interface IWorkOrderShareTokenRepository
{
    Task<WorkOrderShareToken?> GetByHashAsync(string tokenHash, CancellationToken cancellationToken = default);

    /// <summary>Links de la orden que todavía no se revocaron.</summary>
    Task<IReadOnlyList<WorkOrderShareToken>> GetUnrevokedByActivityAsync(Guid activityId, CancellationToken cancellationToken = default);

    Task AddAsync(WorkOrderShareToken token, CancellationToken cancellationToken = default);
}
