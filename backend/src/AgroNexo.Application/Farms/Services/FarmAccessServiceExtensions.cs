namespace AgroNexo.Application.Farms.Services;

public static class FarmAccessServiceExtensions
{
    /// <summary>
    /// Acceso para cambiar algo del campo: sin acceso, 404; sin el permiso pedido, 403 con <paramref name="deniedMessage"/>.
    /// El campo no puede estar archivado.
    /// </summary>
    public static async Task<FarmAccess> GetEditAccessAsync(
        this IFarmAccessService farmAccessService,
        Guid farmId,
        string firebaseUid,
        Func<FarmAccess, bool> isAllowed,
        string deniedMessage,
        CancellationToken cancellationToken)
    {
        var access = await farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        if (!isAllowed(access))
            throw new UnauthorizedAccessException(deniedMessage);

        access.Farm.EnsureNotArchived();
        return access;
    }
}
