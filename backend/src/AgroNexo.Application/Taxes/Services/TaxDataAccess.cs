using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.Services;

/// <summary>Quien mira, el campo y el CUIT del campo sobre el que trabaja.</summary>
public sealed record TaxDataScope(FarmAccess Access, TaxEntity TaxEntity);

/// <summary>
/// Puerta de entrada a todo lo fiscal de un CUIT del campo (vencimientos, documentos, cierres): sin acceso al campo,
/// 404; del equipo pero ni productor ni contador, 403; un CUIT que no está en el campo, 404; para cambiar algo, el
/// campo no puede estar archivado.
/// </summary>
public interface ITaxDataAccess
{
    Task<TaxDataScope> GetReadScopeAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default);

    Task<TaxDataScope> GetEditScopeAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Como <see cref="GetEditScopeAsync"/>, pero solo para el contador del equipo (revisar, cerrar el mes).</summary>
    Task<TaxDataScope> GetAccountantScopeAsync(Guid farmId, Guid taxEntityId, string firebaseUid, string deniedMessage, CancellationToken cancellationToken = default);
}

public class TaxDataAccess : ITaxDataAccess
{
    public const string CannotManageTaxDataMessage =
        "Solo el productor o el contador del equipo pueden ver y cargar los datos fiscales del campo.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ITaxEntityRepository _taxEntityRepository;

    public TaxDataAccess(IFarmAccessService farmAccessService, ITaxEntityRepository taxEntityRepository)
    {
        _farmAccessService = farmAccessService;
        _taxEntityRepository = taxEntityRepository;
    }

    public async Task<TaxDataScope> GetReadScopeAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        if (!access.CanManageTaxData)
            throw new UnauthorizedAccessException(CannotManageTaxDataMessage);

        return new TaxDataScope(access, await GetTaxEntityAsync(farmId, taxEntityId, cancellationToken));
    }

    public async Task<TaxDataScope> GetEditScopeAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetEditAccessAsync(
            farmId, firebaseUid, a => a.CanManageTaxData, CannotManageTaxDataMessage, cancellationToken);

        return new TaxDataScope(access, await GetTaxEntityAsync(farmId, taxEntityId, cancellationToken));
    }

    public async Task<TaxDataScope> GetAccountantScopeAsync(Guid farmId, Guid taxEntityId, string firebaseUid, string deniedMessage, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetEditAccessAsync(
            farmId, firebaseUid, a => a.IsAccountant, deniedMessage, cancellationToken);

        return new TaxDataScope(access, await GetTaxEntityAsync(farmId, taxEntityId, cancellationToken));
    }

    private async Task<TaxEntity> GetTaxEntityAsync(Guid farmId, Guid taxEntityId, CancellationToken cancellationToken)
    {
        var link = await _taxEntityRepository.GetFarmLinkAsync(farmId, taxEntityId, cancellationToken)
            ?? throw new EntityNotFoundException("CUIT", taxEntityId);
        return link.TaxEntity!;
    }
}
