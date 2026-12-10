using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.Services;
using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.UseCases;

/// <summary>
/// Datos fiscales del campo (M14.1): los CUIT que lo explotan, con su participación. Los ven y los cargan solo el
/// productor dueño y el contador del equipo; el resto del equipo recibe 403 y quien no es del campo, 404. Con el campo
/// archivado se pueden ver pero no cambiar. El CUIT es del productor: si ya estaba cargado por otro campo, se reusa.
/// </summary>
public class ManageFarmTaxEntitiesUseCase : IManageFarmTaxEntitiesUseCase
{
    private const string CannotManageTaxDataMessage =
        "Solo el productor o el contador del equipo pueden ver y cargar los datos fiscales del campo.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ITaxEntityRepository _taxEntityRepository;
    private readonly ITaxStatusResponseFactory _statusResponseFactory;
    private readonly IUnitOfWork _unitOfWork;

    public ManageFarmTaxEntitiesUseCase(
        IFarmAccessService farmAccessService,
        ITaxEntityRepository taxEntityRepository,
        ITaxStatusResponseFactory statusResponseFactory,
        IUnitOfWork unitOfWork)
    {
        _farmAccessService = farmAccessService;
        _taxEntityRepository = taxEntityRepository;
        _statusResponseFactory = statusResponseFactory;
        _unitOfWork = unitOfWork;
    }

    public async Task<IReadOnlyList<FarmTaxEntityResponse>> ListAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        if (!access.CanManageTaxData)
            throw new UnauthorizedAccessException(CannotManageTaxDataMessage);

        var links = await _taxEntityRepository.GetFarmLinksAsync(farmId, cancellationToken);
        var statuses = await _statusResponseFactory.SummariesAsync(
            links.Select(l => l.TaxEntityId).ToList(), access, cancellationToken);
        return links.Select(l => ToResponse(l, statuses[l.TaxEntityId])).ToList();
    }

    public async Task<FarmTaxEntityResponse> AddAsync(Guid farmId, FarmTaxEntityRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var access = await GetEditAccessAsync(farmId, firebaseUid, cancellationToken);
        var sharePercent = request.SharePercent ?? FarmTaxEntity.MaxTotalSharePercent;

        var links = await _taxEntityRepository.GetFarmLinksAsync(farmId, cancellationToken);
        var cuit = CuitRules.Normalize(request.Cuit);
        if (links.Any(l => l.TaxEntity!.Cuit == cuit))
            throw new DuplicateFarmRecordException($"El CUIT {CuitRules.Format(cuit)} ya está cargado en este campo.");

        FarmTaxEntity.EnsureTotalShare(links.Select(l => l.SharePercent).Append(sharePercent));

        var taxEntity = await _taxEntityRepository.GetByCuitAsync(access.Farm.ProducerId, cuit, cancellationToken);
        if (taxEntity == null)
        {
            taxEntity = new TaxEntity(
                access.Farm.ProducerId, request.Cuit, request.LegalName, request.Type!.Value, request.VatCondition!.Value,
                request.Province, request.HasMultilateralAgreement);
            await _taxEntityRepository.AddAsync(taxEntity, cancellationToken);
        }
        else
        {
            taxEntity.Update(
                request.Cuit, request.LegalName, request.Type!.Value, request.VatCondition!.Value,
                request.Province, request.HasMultilateralAgreement);
        }

        var link = new FarmTaxEntity(farmId, taxEntity, sharePercent);
        await _taxEntityRepository.AddFarmLinkAsync(link, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(link, access, cancellationToken);
    }

    public async Task<FarmTaxEntityResponse> UpdateAsync(Guid farmId, Guid taxEntityId, FarmTaxEntityRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var access = await GetEditAccessAsync(farmId, firebaseUid, cancellationToken);

        var links = await _taxEntityRepository.GetFarmLinksAsync(farmId, cancellationToken);
        var link = links.FirstOrDefault(l => l.TaxEntityId == taxEntityId)
            ?? throw new EntityNotFoundException("CUIT", taxEntityId);
        var taxEntity = link.TaxEntity!;

        // Corregir el número no puede pisar otro CUIT que el productor ya tiene cargado.
        var cuit = CuitRules.Normalize(request.Cuit);
        if (cuit != taxEntity.Cuit)
        {
            var other = await _taxEntityRepository.GetByCuitAsync(access.Farm.ProducerId, cuit, cancellationToken);
            if (other != null)
                throw new DuplicateFarmRecordException($"El productor ya tiene cargado el CUIT {CuitRules.Format(cuit)}.");
        }

        var sharePercent = request.SharePercent ?? link.SharePercent;
        FarmTaxEntity.EnsureTotalShare(links.Where(l => l.Id != link.Id).Select(l => l.SharePercent).Append(sharePercent));

        taxEntity.Update(
            request.Cuit, request.LegalName, request.Type!.Value, request.VatCondition!.Value,
            request.Province, request.HasMultilateralAgreement);
        link.ChangeShare(sharePercent);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await ToResponseAsync(link, access, cancellationToken);
    }

    public async Task RemoveAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await GetEditAccessAsync(farmId, firebaseUid, cancellationToken);

        var link = await _taxEntityRepository.GetFarmLinkAsync(farmId, taxEntityId, cancellationToken)
            ?? throw new EntityNotFoundException("CUIT", taxEntityId);

        _taxEntityRepository.RemoveFarmLink(link);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Cambiar datos fiscales: productor dueño o contador del equipo, con el campo sin archivar.</summary>
    private Task<FarmAccess> GetEditAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken) =>
        _farmAccessService.GetEditAccessAsync(
            farmId, firebaseUid, a => a.CanManageTaxData, CannotManageTaxDataMessage, cancellationToken);

    private async Task<FarmTaxEntityResponse> ToResponseAsync(
        FarmTaxEntity link, FarmAccess access, CancellationToken cancellationToken)
    {
        var statuses = await _statusResponseFactory.SummariesAsync(new[] { link.TaxEntityId }, access, cancellationToken);
        return ToResponse(link, statuses[link.TaxEntityId]);
    }

    private static FarmTaxEntityResponse ToResponse(FarmTaxEntity link, TaxStatusSummaryResponse status)
    {
        var taxEntity = link.TaxEntity!;
        return new FarmTaxEntityResponse
        {
            Id = taxEntity.Id,
            Cuit = taxEntity.Cuit,
            FormattedCuit = CuitRules.Format(taxEntity.Cuit),
            LegalName = taxEntity.LegalName,
            Type = taxEntity.Type,
            VatCondition = taxEntity.VatCondition,
            Province = taxEntity.Province,
            HasMultilateralAgreement = taxEntity.HasMultilateralAgreement,
            SharePercent = link.SharePercent,
            Status = status
        };
    }
}
