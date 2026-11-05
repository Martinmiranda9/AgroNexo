using AgroNexo.Application.Common.Models;
using AgroNexo.Application.Farms.DTOs;

namespace AgroNexo.Application.Farms.UseCases;

public interface IManageFarmActivitiesUseCase
{
    /// <summary>Actividades, órdenes y tareas del campo que quien mira puede ver, paginadas.</summary>
    Task<PagedResult<FarmActivityResponse>> ListAsync(Guid farmId, FarmActivityFilterRequest filter, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Detalle de una orden o tarea, con el dibujo del lote y el historial de estados.</summary>
    Task<FarmActivityDetailResponse> GetAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>
    /// Registra una actividad, orden o tarea. Las órdenes agronómicas solo las crean el dueño y el agrónomo; las tareas y
    /// los registros sueltos, cualquiera del equipo.
    /// </summary>
    Task<FarmActivityResponse> CreateAsync(Guid farmId, FarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El dueño o quien la registró la corrige (no cambia el estado).</summary>
    Task<FarmActivityResponse> UpdateAsync(Guid farmId, Guid activityId, FarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El dueño, quien la registró o su responsable cambia el estado.</summary>
    Task<FarmActivityResponse> UpdateStatusAsync(Guid farmId, Guid activityId, UpdateFarmActivityStatusRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El dueño, quien la registró o su responsable la finaliza con lo que realmente se hizo.</summary>
    Task<FarmActivityResponse> ExecuteAsync(Guid farmId, Guid activityId, ExecuteFarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Copia una orden para otro lote; queda Pendiente.</summary>
    Task<FarmActivityResponse> DuplicateAsync(Guid farmId, Guid activityId, DuplicateFarmActivityRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El dueño o quien la registró la borra.</summary>
    Task DeleteAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default);
}
