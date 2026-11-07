using AgroNexo.Application.Farms.DTOs;

namespace AgroNexo.Application.Farms.UseCases;

public interface IManageCampaignPlanUseCase
{
    /// <summary>Plan de la campaña por lote, con lo sembrado, para el dueño o un profesional del equipo.</summary>
    Task<CampaignPlanResponse> GetAsync(Guid farmId, Guid campaignId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Planificado contra sembrado de la campaña: total, por cultivo y por lote.</summary>
    Task<CampaignPlanProgressResponse> GetProgressAsync(Guid farmId, Guid campaignId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>
    /// Plan sugerido a partir de otra campaña (por defecto, la anterior), con la rotación sugerida. No guarda nada.
    /// </summary>
    Task<CampaignPlanSuggestionResponse> GetSuggestionAsync(Guid farmId, Guid campaignId, Guid? sourceCampaignId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño o el agrónomo del equipo planifican un cultivo en un lote.</summary>
    Task<CampaignPlanEntryResponse> AddAsync(Guid farmId, Guid campaignId, NewCampaignPlanEntryRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor dueño o el agrónomo del equipo planifican varios cultivos de una vez: todos o ninguno.</summary>
    Task<IReadOnlyList<CampaignPlanEntryResponse>> AddBatchAsync(Guid farmId, Guid campaignId, CampaignPlanBatchRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>
    /// El productor dueño o el agrónomo del equipo corrigen el plan de un cultivo; cambiar el cultivo de un lote ya
    /// sembrado es solo del productor.
    /// </summary>
    Task<CampaignPlanEntryResponse> UpdateAsync(Guid farmId, Guid campaignId, Guid lotCropId, CampaignPlanEntryRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>
    /// El productor dueño o el agrónomo del equipo sacan un cultivo del plan; si ya se sembró, solo el productor.
    /// </summary>
    Task DeleteAsync(Guid farmId, Guid campaignId, Guid lotCropId, string firebaseUid, CancellationToken cancellationToken = default);
}
