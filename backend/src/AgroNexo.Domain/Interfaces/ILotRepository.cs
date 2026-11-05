using AgroNexo.Domain.Entities;

namespace AgroNexo.Domain.Interfaces;

/// <summary>Lo mínimo de un lote para nombrarlo en una actividad.</summary>
public sealed record LotHeader(string Name, decimal Hectares);

/// <summary>
/// Lotes de un campo con sus cultivos. Las entidades quedan trackeadas: los cambios se guardan con la unidad de trabajo.
/// </summary>
public interface ILotRepository
{
    /// <summary>Lote activo del campo, con sus cultivos y etiquetas.</summary>
    Task<Lot?> GetByIdAsync(Guid farmId, Guid lotId, CancellationToken cancellationToken = default);

    /// <summary>Lote activo del campo que tiene ese cultivo, con sus cultivos y etiquetas.</summary>
    Task<Lot?> GetByCropIdAsync(Guid farmId, Guid lotCropId, CancellationToken cancellationToken = default);

    /// <summary>Lotes activos del campo con esos ids, con sus cultivos y etiquetas; los que no están no vienen.</summary>
    Task<IReadOnlyList<Lot>> GetByIdsAsync(Guid farmId, IReadOnlyCollection<Guid> lotIds, CancellationToken cancellationToken = default);

    /// <summary>Lotes activos del campo, con sus cultivos y etiquetas, ordenados por nombre.</summary>
    Task<IReadOnlyList<Lot>> GetByFarmAsync(Guid farmId, CancellationToken cancellationToken = default);

    /// <summary>Nombres de los lotes activos del campo, salvo los de <paramref name="excludeIds"/>.</summary>
    Task<IReadOnlyList<string>> GetNamesByFarmAsync(Guid farmId, IReadOnlyCollection<Guid> excludeIds, CancellationToken cancellationToken = default);

    /// <summary>
    /// Nombre y hectáreas de lotes por id, incluidos los dados de baja (las actividades viejas los siguen nombrando y los
    /// totales de insumos de una orden salen de sus hectáreas).
    /// </summary>
    Task<IReadOnlyDictionary<Guid, LotHeader>> GetHeadersAsync(IReadOnlyCollection<Guid> lotIds, CancellationToken cancellationToken = default);

    Task<bool> NameExistsAsync(Guid farmId, string name, Guid? excludeId = null, CancellationToken cancellationToken = default);

    /// <summary>¿Algún lote activo tiene cultivos en la campaña?</summary>
    Task<bool> AnyCropInCampaignAsync(Guid campaignId, CancellationToken cancellationToken = default);

    Task AddAsync(Lot lot, CancellationToken cancellationToken = default);
    Task AddRangeAsync(IEnumerable<Lot> lots, CancellationToken cancellationToken = default);
    Task AddCropAsync(LotCrop lotCrop, CancellationToken cancellationToken = default);
    void RemoveCrop(LotCrop lotCrop);
}
