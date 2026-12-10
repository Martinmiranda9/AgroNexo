using AgroNexo.Application.Taxes.DTOs;

namespace AgroNexo.Application.Taxes.UseCases;

public interface IManageTaxStatusUseCase
{
    /// <summary>Las consultas del estado fiscal de un CUIT del campo, la más reciente primero.</summary>
    Task<IReadOnlyList<TaxStatusRecordResponse>> GetHistoryAsync(
        Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Carga una consulta nueva y devuelve el semáforo del CUIT con ella.</summary>
    Task<TaxStatusSummaryResponse> RecordAsync(
        Guid farmId, Guid taxEntityId, TaxStatusRecordRequest request, string firebaseUid, CancellationToken cancellationToken = default);
}
