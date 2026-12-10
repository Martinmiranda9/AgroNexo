using AgroNexo.Application.Farms.DTOs;

namespace AgroNexo.Application.Farms.UseCases;

public interface IManageHarvestUseCase
{
    /// <summary>Cosecha de la campaña por cultivo del plan, con totales por cultivo, para todo el equipo.</summary>
    Task<CampaignHarvestResponse> GetAsync(Guid farmId, Guid campaignId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño o el agrónomo cargan o corrigen a mano la cosecha de un cultivo.</summary>
    Task<HarvestEntryResponse> RecordAsync(Guid farmId, Guid campaignId, Guid lotCropId, HarvestRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Borra la carga a mano: el cultivo vuelve a sumar lo de sus órdenes de cosecha.</summary>
    Task<HarvestEntryResponse> ClearAsync(Guid farmId, Guid campaignId, Guid lotCropId, string firebaseUid, CancellationToken cancellationToken = default);
}
