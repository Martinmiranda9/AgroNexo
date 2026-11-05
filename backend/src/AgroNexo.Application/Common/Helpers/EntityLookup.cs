using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Application.Common.Helpers;

public static class EntityLookup
{
    /// <summary>Si alguno de los ids pedidos no vino, 404 con el primero que falta.</summary>
    public static void EnsureAllFound<T>(
        IEnumerable<Guid> requestedIds,
        IReadOnlyCollection<T> found,
        Func<T, Guid> idOf,
        string entityName)
    {
        var missing = requestedIds.FirstOrDefault(id => found.All(item => idOf(item) != id));
        if (missing != Guid.Empty)
            throw new EntityNotFoundException(entityName, missing);
    }
}
