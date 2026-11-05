using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// Etiquetas libres de los lotes de un campo ("Alquilado", "Ambiente bajo"). Las ve todo el equipo. Las crea, renombra y
/// borra el productor dueño; las asignan a los lotes el productor o el ingeniero agrónomo del equipo. Sin acceso al
/// campo, 404; un profesional sin permiso, 403. Con el campo archivado no se cambian.
/// </summary>
public class ManageLotTagsUseCase : IManageLotTagsUseCase
{
    private const string OnlyOwnerManagesTagsMessage = "Solo el productor puede crear, renombrar o borrar etiquetas.";

    private const string CannotAssignTagsMessage =
        "Solo el productor o el ingeniero agrónomo del equipo pueden asignar etiquetas a los lotes.";

    private readonly IFarmAccessService _farmAccessService;
    private readonly ILotTagRepository _lotTagRepository;
    private readonly ILotRepository _lotRepository;
    private readonly ILotAuthorDirectory _lotAuthorDirectory;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageLotTagsUseCase(
        IFarmAccessService farmAccessService,
        ILotTagRepository lotTagRepository,
        ILotRepository lotRepository,
        ILotAuthorDirectory lotAuthorDirectory,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _farmAccessService = farmAccessService;
        _lotTagRepository = lotTagRepository;
        _lotRepository = lotRepository;
        _lotAuthorDirectory = lotAuthorDirectory;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    public async Task<IReadOnlyList<LotTagResponse>> ListAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var tags = await _lotTagRepository.GetByFarmAsync(farmId, cancellationToken);
        return tags.Select(FarmPlanningMapper.ToResponse).ToList();
    }

    public async Task<LotTagResponse> CreateAsync(Guid farmId, LotTagRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        await GetOwnerAccessAsync(farmId, firebaseUid, cancellationToken);
        await EnsureNameAvailableAsync(farmId, request.Name, null, cancellationToken);

        var tag = new LotTag(farmId, request.Name);
        await _lotTagRepository.AddAsync(tag, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return FarmPlanningMapper.ToResponse(tag);
    }

    public async Task<LotTagResponse> RenameAsync(Guid farmId, Guid tagId, LotTagRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        await GetOwnerAccessAsync(farmId, firebaseUid, cancellationToken);

        var tag = await GetTagAsync(farmId, tagId, cancellationToken);

        await EnsureNameAvailableAsync(farmId, request.Name, tagId, cancellationToken);

        tag.Rename(request.Name);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return FarmPlanningMapper.ToResponse(tag);
    }

    public async Task DeleteAsync(Guid farmId, Guid tagId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await GetOwnerAccessAsync(farmId, firebaseUid, cancellationToken);

        var tag = await GetTagAsync(farmId, tagId, cancellationToken);

        _lotTagRepository.Remove(tag);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<LotResponse> SetLotTagsAsync(Guid farmId, Guid lotId, SetLotTagsRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        if (request == null) throw new ArgumentNullException(nameof(request));

        var access = await _farmAccessService.GetEditAccessAsync(
            farmId, firebaseUid, a => a.CanEditLots, CannotAssignTagsMessage, cancellationToken);

        var lot = await _lotRepository.GetByIdAsync(farmId, lotId, cancellationToken)
            ?? throw new EntityNotFoundException("Lote", lotId);

        var tagIds = request.TagIds.Distinct().ToList();
        var tags = await _lotTagRepository.GetByIdsAsync(farmId, tagIds, cancellationToken);
        EntityLookup.EnsureAllFound(tagIds, tags, t => t.Id, "Etiqueta");

        lot.SetTags(tags);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var authors = await _lotAuthorDirectory.LoadAsync(new[] { lot }, access, cancellationToken);
        return FarmPlanningMapper.ToResponse(lot, FarmCalendar.Today(_clock), authors);
    }

    /// <summary>Crear, renombrar y borrar etiquetas: solo el productor dueño, con el campo sin archivar.</summary>
    private Task GetOwnerAccessAsync(Guid farmId, string firebaseUid, CancellationToken cancellationToken) =>
        _farmAccessService.GetEditAccessAsync(farmId, firebaseUid, a => a.IsOwner, OnlyOwnerManagesTagsMessage, cancellationToken);

    private async Task<LotTag> GetTagAsync(Guid farmId, Guid tagId, CancellationToken cancellationToken) =>
        await _lotTagRepository.GetByIdAsync(farmId, tagId, cancellationToken)
            ?? throw new EntityNotFoundException("Etiqueta", tagId);

    private async Task EnsureNameAvailableAsync(Guid farmId, string name, Guid? excludeId, CancellationToken cancellationToken)
    {
        if (await _lotTagRepository.NameExistsAsync(farmId, name, excludeId, cancellationToken))
            throw new DuplicateFarmRecordException($"Ya hay una etiqueta {name.Trim()} en este campo.");
    }
}
