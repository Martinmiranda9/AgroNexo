using AgroNexo.Application.Farms.DTOs;

namespace AgroNexo.Application.Farms.UseCases;

public interface IManageLotTagsUseCase
{
    /// <summary>Etiquetas de lotes del campo, para el dueño o un profesional del equipo.</summary>
    Task<IReadOnlyList<LotTagResponse>> ListAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño crea una etiqueta de lotes.</summary>
    Task<LotTagResponse> CreateAsync(Guid farmId, LotTagRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño cambia el nombre de una etiqueta.</summary>
    Task<LotTagResponse> RenameAsync(Guid farmId, Guid tagId, LotTagRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño borra una etiqueta; se saca de los lotes que la tenían.</summary>
    Task DeleteAsync(Guid farmId, Guid tagId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño o el agrónomo del equipo eligen las etiquetas de un lote.</summary>
    Task<LotResponse> SetLotTagsAsync(Guid farmId, Guid lotId, SetLotTagsRequest request, string firebaseUid, CancellationToken cancellationToken = default);
}
