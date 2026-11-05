using AgroNexo.Domain.Entities;

namespace AgroNexo.Domain.Interfaces;

/// <summary>
/// Etiquetas de los lotes de un campo. Las entidades quedan trackeadas: los cambios se guardan con la unidad de trabajo.
/// </summary>
public interface ILotTagRepository
{
    /// <summary>Etiquetas del campo, ordenadas por nombre.</summary>
    Task<IReadOnlyList<LotTag>> GetByFarmAsync(Guid farmId, CancellationToken cancellationToken = default);

    Task<LotTag?> GetByIdAsync(Guid farmId, Guid tagId, CancellationToken cancellationToken = default);

    /// <summary>Las etiquetas del campo con esos ids; las que no existen o son de otro campo no vienen.</summary>
    Task<IReadOnlyList<LotTag>> GetByIdsAsync(Guid farmId, IReadOnlyCollection<Guid> tagIds, CancellationToken cancellationToken = default);

    Task<bool> NameExistsAsync(Guid farmId, string name, Guid? excludeId = null, CancellationToken cancellationToken = default);

    Task AddAsync(LotTag tag, CancellationToken cancellationToken = default);

    /// <summary>Borra la etiqueta; se saca sola de los lotes que la tenían.</summary>
    void Remove(LotTag tag);
}
