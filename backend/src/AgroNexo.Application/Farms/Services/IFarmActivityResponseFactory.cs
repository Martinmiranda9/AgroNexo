using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Domain.Entities;

namespace AgroNexo.Application.Farms.Services;

/// <summary>
/// Arma las respuestas de actividades y órdenes con el lote, quién la registró, el responsable, los insumos con sus
/// totales y qué puede hacer quien mira.
/// </summary>
public interface IFarmActivityResponseFactory
{
    Task<List<FarmActivityResponse>> BuildAsync(
        IReadOnlyCollection<FarmActivity> activities,
        FarmAccess access,
        CancellationToken cancellationToken = default);

    /// <summary>El detalle: además, el dibujo del lote y el historial de estados (la actividad tiene que traerlo cargado).</summary>
    Task<FarmActivityDetailResponse> BuildDetailAsync(
        FarmActivity activity,
        FarmAccess access,
        CancellationToken cancellationToken = default);
}
