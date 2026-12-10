using AgroNexo.Domain.Entities;

namespace AgroNexo.Domain.Interfaces;

/// <summary>
/// CUIT de los productores y su vínculo con los campos. Las entidades quedan trackeadas: los cambios se guardan con la
/// unidad de trabajo.
/// </summary>
public interface ITaxEntityRepository
{
    /// <summary>Los CUIT del campo con sus datos, ordenados por participación (mayor primero) y razón social.</summary>
    Task<IReadOnlyList<FarmTaxEntity>> GetFarmLinksAsync(Guid farmId, CancellationToken cancellationToken = default);

    /// <summary>Los CUIT de varios campos con sus datos (para la cartera del contador, entre tenants).</summary>
    Task<IReadOnlyList<FarmTaxEntity>> GetFarmLinksAsync(IReadOnlyCollection<Guid> farmIds, CancellationToken cancellationToken = default);

    /// <summary>Nombre y apellido de los productores, por id (entre tenants: los lee el contador).</summary>
    Task<IReadOnlyDictionary<Guid, string>> GetProducerNamesAsync(IReadOnlyCollection<Guid> producerIds, CancellationToken cancellationToken = default);

    /// <summary>El vínculo del CUIT con el campo, con los datos del CUIT; null si ese CUIT no está en el campo.</summary>
    Task<FarmTaxEntity?> GetFarmLinkAsync(Guid farmId, Guid taxEntityId, CancellationToken cancellationToken = default);

    /// <summary>El CUIT del productor con esos 11 dígitos, si ya lo cargó.</summary>
    Task<TaxEntity?> GetByCuitAsync(Guid producerId, string cuit, CancellationToken cancellationToken = default);

    Task AddAsync(TaxEntity taxEntity, CancellationToken cancellationToken = default);

    Task AddFarmLinkAsync(FarmTaxEntity link, CancellationToken cancellationToken = default);

    /// <summary>Saca el CUIT del campo; los datos del CUIT quedan para el productor.</summary>
    void RemoveFarmLink(FarmTaxEntity link);

    /// <summary>Las consultas del estado fiscal del CUIT, la más reciente primero (por fecha de consulta y de carga).</summary>
    Task<IReadOnlyList<TaxStatusRecord>> GetStatusHistoryAsync(Guid taxEntityId, CancellationToken cancellationToken = default);

    /// <summary>La consulta vigente (la más reciente) de cada CUIT; los que nunca se consultaron no vienen.</summary>
    Task<IReadOnlyDictionary<Guid, TaxStatusRecord>> GetLatestStatusesAsync(
        IReadOnlyCollection<Guid> taxEntityIds,
        CancellationToken cancellationToken = default);

    Task AddStatusRecordAsync(TaxStatusRecord record, CancellationToken cancellationToken = default);
}
