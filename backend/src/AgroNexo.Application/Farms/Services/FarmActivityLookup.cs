using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Farms.Services;

public static class FarmActivityLookup
{
    /// <summary>
    /// La actividad para cambiarla, con el campo sin archivar. Una tarea privada ajena no existe para quien mira (404); el
    /// resto lo ve el equipo, así que el permiso de cambiarla se responde aparte con 403.
    /// </summary>
    public static async Task<FarmActivity> GetVisibleForChangeAsync(
        this IFarmActivityRepository repository,
        Guid farmId,
        Guid activityId,
        FarmAccess access,
        CancellationToken cancellationToken)
    {
        access.Farm.EnsureNotArchived();

        var activity = await repository.GetByIdAsync(farmId, activityId, cancellationToken);
        if (activity == null || !access.CanSee(activity))
            throw new EntityNotFoundException("Actividad", activityId);

        return activity;
    }
}
