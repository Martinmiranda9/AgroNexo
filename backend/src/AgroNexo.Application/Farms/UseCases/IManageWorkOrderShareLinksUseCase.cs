using AgroNexo.Application.Farms.DTOs;

namespace AgroNexo.Application.Farms.UseCases;

public interface IManageWorkOrderShareLinksUseCase
{
    /// <summary>
    /// El dueño o quien registró la orden genera un link nuevo para el contratista; los anteriores de la misma orden dejan
    /// de servir.
    /// </summary>
    Task<WorkOrderShareLinkResponse> CreateAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>La orden como la ve el contratista, sin sesión. Un link vencido o desconocido responde 404.</summary>
    Task<PublicWorkOrderResponse> GetAsync(string token, CancellationToken cancellationToken = default);

    /// <summary>El contratista marca el avance o la termina con lo que hizo.</summary>
    Task<PublicWorkOrderResponse> ReportProgressAsync(string token, PublicWorkOrderProgressRequest request, CancellationToken cancellationToken = default);
}
