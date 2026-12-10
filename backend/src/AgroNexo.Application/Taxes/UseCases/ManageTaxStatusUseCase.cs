using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.UseCases;

/// <summary>
/// Estado fiscal de los CUIT del campo (M14.2): consultas del SISA, el RENSPA y el domicilio fiscal electrónico que
/// cargan a mano el productor dueño o el contador del equipo, con su historial. El resto del equipo recibe 403 y quien
/// no es del campo, 404. Con el campo archivado se ve el historial pero no se cargan consultas.
/// </summary>
public class ManageTaxStatusUseCase : IManageTaxStatusUseCase
{
    private const string CannotManageTaxDataMessage =
        "Solo el productor o el contador del equipo pueden ver y cargar el estado fiscal del campo.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ITaxEntityRepository _taxEntityRepository;
    private readonly ITaxStatusResponseFactory _responseFactory;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageTaxStatusUseCase(
        IFarmAccessService farmAccessService,
        ITaxEntityRepository taxEntityRepository,
        ITaxStatusResponseFactory responseFactory,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _farmAccessService = farmAccessService;
        _taxEntityRepository = taxEntityRepository;
        _responseFactory = responseFactory;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    public async Task<IReadOnlyList<TaxStatusRecordResponse>> GetHistoryAsync(
        Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        if (!access.CanManageTaxData)
            throw new UnauthorizedAccessException(CannotManageTaxDataMessage);

        await EnsureCuitInFarmAsync(farmId, taxEntityId, cancellationToken);

        var history = await _taxEntityRepository.GetStatusHistoryAsync(taxEntityId, cancellationToken);
        return await _responseFactory.ToResponsesAsync(history, access, cancellationToken);
    }

    public async Task<TaxStatusSummaryResponse> RecordAsync(
        Guid farmId, Guid taxEntityId, TaxStatusRecordRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var access = await _farmAccessService.GetEditAccessAsync(
            farmId, firebaseUid, a => a.CanManageTaxData, CannotManageTaxDataMessage, cancellationToken);

        await EnsureCuitInFarmAsync(farmId, taxEntityId, cancellationToken);

        var record = new TaxStatusRecord(
            taxEntityId,
            request.SisaStatus!.Value,
            request.RenspaStatus!.Value,
            request.ElectronicAddressChecked,
            request.CheckedOn!.Value,
            FarmCalendar.Today(_clock),
            access.Professional?.Id);

        await _taxEntityRepository.AddStatusRecordAsync(record, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var summaries = await _responseFactory.SummariesAsync(new[] { taxEntityId }, access, cancellationToken);
        return summaries[taxEntityId];
    }

    private async Task EnsureCuitInFarmAsync(Guid farmId, Guid taxEntityId, CancellationToken cancellationToken)
    {
        _ = await _taxEntityRepository.GetFarmLinkAsync(farmId, taxEntityId, cancellationToken)
            ?? throw new EntityNotFoundException("CUIT", taxEntityId);
    }
}
