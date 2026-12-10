using AgroNexo.Application.Taxes.DTOs;

namespace AgroNexo.Application.Taxes.UseCases;

public interface IManageFarmTaxEntitiesUseCase
{
    /// <summary>Los CUIT del campo, para el productor dueño o el contador del equipo.</summary>
    Task<IReadOnlyList<FarmTaxEntityResponse>> ListAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>
    /// Suma un CUIT al campo. Si el productor ya tenía ese CUIT cargado (por otro campo), se reusa y se actualizan sus
    /// datos con los que llegan.
    /// </summary>
    Task<FarmTaxEntityResponse> AddAsync(Guid farmId, FarmTaxEntityRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Corrige los datos de un CUIT del campo y su participación.</summary>
    Task<FarmTaxEntityResponse> UpdateAsync(Guid farmId, Guid taxEntityId, FarmTaxEntityRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Saca el CUIT del campo; sus datos quedan guardados para el productor.</summary>
    Task RemoveAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default);
}
