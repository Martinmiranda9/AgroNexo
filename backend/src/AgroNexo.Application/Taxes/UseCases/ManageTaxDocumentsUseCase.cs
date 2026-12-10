using AgroNexo.Application.Common.Interfaces;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.Services;
using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.UseCases;

public interface IManageTaxDocumentsUseCase
{
    /// <summary>Los documentos de un mes (sin mes, el en curso): lo esperado, lo recibido y lo que falta.</summary>
    Task<TaxDocumentMonthResponse> GetMonthAsync(Guid farmId, Guid taxEntityId, string? month, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El productor o el contador suben un documento con su archivo (PDF, JPG o PNG de hasta 10 MB).</summary>
    Task<TaxDocumentMonthResponse> UploadAsync(Guid farmId, Guid taxEntityId, TaxDocumentRequest request, TaxDocumentUpload file, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El contador marca un documento como recibido sin archivo (lo recibió por otro lado).</summary>
    Task<TaxDocumentMonthResponse> MarkReceivedAsync(Guid farmId, Guid taxEntityId, TaxDocumentRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El contador marca un documento como revisado, o le saca la revisión.</summary>
    Task<TaxDocumentMonthResponse> ReviewAsync(Guid farmId, Guid taxEntityId, Guid documentId, ReviewTaxDocumentRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Borra un documento que no está revisado, con su archivo.</summary>
    Task<TaxDocumentMonthResponse> DeleteAsync(Guid farmId, Guid taxEntityId, Guid documentId, string firebaseUid, CancellationToken cancellationToken = default);

    Task<TaxDocumentFile> DownloadAsync(Guid farmId, Guid taxEntityId, Guid documentId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Suma algo que se espera todos los meses, desde el mes en curso.</summary>
    Task<TaxDocumentMonthResponse> AddExpectedAsync(Guid farmId, Guid taxEntityId, DocumentChecklistItemRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    Task<TaxDocumentMonthResponse> UpdateExpectedAsync(Guid farmId, Guid taxEntityId, Guid itemId, DocumentChecklistItemRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Deja de esperarlo desde el mes en curso; los meses anteriores no cambian.</summary>
    Task<TaxDocumentMonthResponse> RemoveExpectedAsync(Guid farmId, Guid taxEntityId, Guid itemId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>El contador pasa el mes a pendiente, en revisión o cerrado (o lo reabre). Solo se cierra un mes que ya terminó.</summary>
    Task<TaxDocumentMonthResponse> ChangeCloseAsync(Guid farmId, Guid taxEntityId, string month, MonthlyCloseRequest request, string firebaseUid, CancellationToken cancellationToken = default);
}

/// <summary>
/// Documentos del mes de un CUIT del campo (M14.4): lo que el contador espera cada mes, lo que se sube y lo que falta.
/// Los ven y los cargan el productor dueño y el contador del equipo; marcar recibido sin archivo y revisar es solo del
/// contador. Con el campo archivado, solo lectura.
/// </summary>
public class ManageTaxDocumentsUseCase : IManageTaxDocumentsUseCase
{
    public const string OnlyAccountantReceivesMessage = "Solo el contador del equipo puede marcar un documento como recibido sin archivo.";
    public const string OnlyAccountantReviewsMessage = "Solo el contador del equipo puede revisar los documentos.";
    public const string OnlyAccountantClosesMessage = "Solo el contador del equipo puede cerrar el mes.";

    private readonly ITaxDataAccess _taxDataAccess;
    private readonly ITaxDocumentRepository _documentRepository;
    private readonly IProducerRepository _producerRepository;
    private readonly IProfessionalRepository _professionalRepository;
    private readonly IFileStorage _storage;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageTaxDocumentsUseCase(
        ITaxDataAccess taxDataAccess,
        ITaxDocumentRepository documentRepository,
        IProducerRepository producerRepository,
        IProfessionalRepository professionalRepository,
        IFileStorage storage,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _taxDataAccess = taxDataAccess;
        _documentRepository = documentRepository;
        _producerRepository = producerRepository;
        _professionalRepository = professionalRepository;
        _storage = storage;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    private TaxMonth CurrentMonth => TaxMonth.Of(FarmCalendar.Today(_clock));

    public async Task<TaxDocumentMonthResponse> GetMonthAsync(Guid farmId, Guid taxEntityId, string? month, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var scope = await _taxDataAccess.GetReadScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var period = string.IsNullOrWhiteSpace(month) ? CurrentMonth : TaxMonth.Parse(month);
        return await BuildMonthAsync(scope, period, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> UploadAsync(Guid farmId, Guid taxEntityId, TaxDocumentRequest request, TaxDocumentUpload file, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(file);
        var scope = await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var period = await ValidateRequestAsync(scope, request, cancellationToken);

        // Hasta 10 MB: se lee entero para reconocer el formato por los primeros bytes antes de guardarlo.
        if (file.Length > TaxDocumentFileRules.MaxBytes)
            throw new DomainValidationException("File", "El archivo no puede pasar de 10 MB.");
        using var buffer = new MemoryStream();
        await file.Content.CopyToAsync(buffer, cancellationToken);
        var format = TaxDocumentFileRules.Validate(buffer.Length, buffer.GetBuffer().AsSpan(0, (int)Math.Min(buffer.Length, TaxDocumentFileRules.HeaderLength)));

        var key = $"tax-documents/{taxEntityId:N}/{period}/{Guid.NewGuid():N}{format.Extension}";
        var document = TaxDocument.WithFile(
            taxEntityId, farmId, period, request.Type!.Value, request.Description, request.CampaignId, request.LotId,
            scope.Access.Professional?.Id, key, file.FileName, format, buffer.Length);
        await CoverAsync(document, request.ChecklistItemId, cancellationToken);

        buffer.Position = 0;
        await _storage.SaveAsync(key, buffer, format.ContentType, cancellationToken);
        try
        {
            await _documentRepository.AddDocumentAsync(document, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            // Si no quedó guardado el documento, el archivo no tiene que quedar suelto.
            await _storage.DeleteAsync(key, CancellationToken.None);
            throw;
        }

        return await BuildMonthAsync(scope, period, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> MarkReceivedAsync(Guid farmId, Guid taxEntityId, TaxDocumentRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var scope = await _taxDataAccess.GetAccountantScopeAsync(farmId, taxEntityId, firebaseUid, OnlyAccountantReceivesMessage, cancellationToken);
        var period = await ValidateRequestAsync(scope, request, cancellationToken);

        var document = TaxDocument.ReceivedWithoutFile(
            taxEntityId, farmId, period, request.Type!.Value, request.Description, request.CampaignId, request.LotId,
            scope.Access.Professional!.Id);
        await CoverAsync(document, request.ChecklistItemId, cancellationToken);

        await _documentRepository.AddDocumentAsync(document, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildMonthAsync(scope, period, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> ReviewAsync(Guid farmId, Guid taxEntityId, Guid documentId, ReviewTaxDocumentRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var scope = await _taxDataAccess.GetAccountantScopeAsync(farmId, taxEntityId, firebaseUid, OnlyAccountantReviewsMessage, cancellationToken);
        var document = await GetDocumentAsync(taxEntityId, documentId, cancellationToken);
        MonthlyClose.EnsureOpen(await _documentRepository.GetCloseAsync(taxEntityId, document.Period, cancellationToken));

        if (request.Reviewed == true) document.MarkReviewed(scope.Access.Professional!.Id);
        else document.UndoReview();

        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildMonthAsync(scope, document.Month, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> DeleteAsync(Guid farmId, Guid taxEntityId, Guid documentId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var scope = await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var document = await GetDocumentAsync(taxEntityId, documentId, cancellationToken);
        MonthlyClose.EnsureOpen(await _documentRepository.GetCloseAsync(taxEntityId, document.Period, cancellationToken));
        document.EnsureCanBeDeleted();

        var key = document.StorageKey;
        _documentRepository.RemoveDocument(document);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        if (key != null) await _storage.DeleteAsync(key, cancellationToken);

        return await BuildMonthAsync(scope, document.Month, cancellationToken);
    }

    public async Task<TaxDocumentFile> DownloadAsync(Guid farmId, Guid taxEntityId, Guid documentId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await _taxDataAccess.GetReadScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var document = await GetDocumentAsync(taxEntityId, documentId, cancellationToken);

        var content = document.StorageKey != null ? await _storage.OpenReadAsync(document.StorageKey, cancellationToken) : null;
        if (content == null)
            throw new EntityNotFoundException("Archivo del documento", documentId);

        return new TaxDocumentFile(content, document.ContentType!, document.FileName!);
    }

    public async Task<TaxDocumentMonthResponse> AddExpectedAsync(Guid farmId, Guid taxEntityId, DocumentChecklistItemRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var scope = await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);

        var item = new DocumentChecklistItem(taxEntityId, request.Type!.Value, request.Description, CurrentMonth);
        await _documentRepository.AddChecklistItemAsync(item, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildMonthAsync(scope, CurrentMonth, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> UpdateExpectedAsync(Guid farmId, Guid taxEntityId, Guid itemId, DocumentChecklistItemRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var scope = await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var item = await GetActiveItemAsync(taxEntityId, itemId, cancellationToken);

        item.Update(request.Type!.Value, request.Description);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildMonthAsync(scope, CurrentMonth, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> RemoveExpectedAsync(Guid farmId, Guid taxEntityId, Guid itemId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var scope = await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var item = await GetActiveItemAsync(taxEntityId, itemId, cancellationToken);

        item.Remove(CurrentMonth);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildMonthAsync(scope, CurrentMonth, cancellationToken);
    }

    public async Task<TaxDocumentMonthResponse> ChangeCloseAsync(Guid farmId, Guid taxEntityId, string month, MonthlyCloseRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var scope = await _taxDataAccess.GetAccountantScopeAsync(farmId, taxEntityId, firebaseUid, OnlyAccountantClosesMessage, cancellationToken);
        var period = TaxMonth.Parse(month);

        var close = await _documentRepository.GetCloseAsync(taxEntityId, period.FirstDay, cancellationToken);
        var isNew = close == null;
        close ??= new MonthlyClose(taxEntityId, period);
        close.ChangeStatus(request.Status!.Value, scope.Access.Professional!.Id, CurrentMonth);

        if (isNew) await _documentRepository.AddCloseAsync(close, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        return await BuildMonthAsync(scope, period, cancellationToken);
    }

    /// <summary>El mes (no posterior al en curso, sin cerrar) y que la campaña y el lote sean del campo.</summary>
    private async Task<TaxMonth> ValidateRequestAsync(TaxDataScope scope, TaxDocumentRequest request, CancellationToken cancellationToken)
    {
        var period = string.IsNullOrWhiteSpace(request.Month) ? CurrentMonth : TaxMonth.Parse(request.Month);
        if (period > CurrentMonth)
            throw new DomainValidationException(nameof(request.Month), "No se cargan documentos de meses que todavía no empezaron.");
        MonthlyClose.EnsureOpen(await _documentRepository.GetCloseAsync(scope.TaxEntity.Id, period.FirstDay, cancellationToken));

        var farmId = scope.Access.Farm.Id;
        if (request.CampaignId is { } campaignId && !await _documentRepository.CampaignBelongsToFarmAsync(farmId, campaignId, cancellationToken))
            throw new DomainValidationException(nameof(request.CampaignId), "La campaña no es de este campo.");
        if (request.LotId is { } lotId && !await _documentRepository.LotBelongsToFarmAsync(farmId, lotId, cancellationToken))
            throw new DomainValidationException(nameof(request.LotId), "El lote no es de este campo.");

        return period;
    }

    /// <summary>Lo asigna a lo esperado que se pidió o, si no se pidió, al primero del mismo tipo que todavía falte.</summary>
    private async Task CoverAsync(TaxDocument document, Guid? checklistItemId, CancellationToken cancellationToken)
    {
        if (checklistItemId is { } itemId)
        {
            var item = await _documentRepository.GetChecklistItemAsync(document.TaxEntityId, itemId, cancellationToken)
                ?? throw new EntityNotFoundException("Documento esperado", itemId);
            document.Cover(item);
            return;
        }

        var checklist = await _documentRepository.GetChecklistAsync(document.TaxEntityId, cancellationToken);
        var documents = await _documentRepository.GetDocumentsAsync(document.TaxEntityId, document.Period, cancellationToken);
        var covered = documents.Select(d => d.ChecklistItemId).OfType<Guid>().ToHashSet();
        var missing = checklist.FirstOrDefault(i => i.Type == document.Type && i.AppliesTo(document.Month) && !covered.Contains(i.Id));
        if (missing != null) document.Cover(missing);
    }

    private async Task<TaxDocument> GetDocumentAsync(Guid taxEntityId, Guid documentId, CancellationToken cancellationToken) =>
        await _documentRepository.GetDocumentAsync(taxEntityId, documentId, cancellationToken)
            ?? throw new EntityNotFoundException("Documento", documentId);

    private async Task<DocumentChecklistItem> GetActiveItemAsync(Guid taxEntityId, Guid itemId, CancellationToken cancellationToken)
    {
        var item = await _documentRepository.GetChecklistItemAsync(taxEntityId, itemId, cancellationToken);
        if (item == null || !item.IsActive)
            throw new EntityNotFoundException("Documento esperado", itemId);
        return item;
    }

    private async Task<TaxDocumentMonthResponse> BuildMonthAsync(TaxDataScope scope, TaxMonth month, CancellationToken cancellationToken)
    {
        var taxEntityId = scope.TaxEntity.Id;
        var checklist = await _documentRepository.GetChecklistAsync(taxEntityId, cancellationToken);
        var documents = await _documentRepository.GetDocumentsAsync(taxEntityId, month.FirstDay, cancellationToken);
        var authors = await LoadAuthorsAsync(scope.Access, documents, cancellationToken);
        var close = await _documentRepository.GetCloseAsync(taxEntityId, month.FirstDay, cancellationToken);

        var expected = checklist
            .Where(i => i.AppliesTo(month))
            .Select(i =>
            {
                var ids = documents.Where(d => d.ChecklistItemId == i.Id).Select(d => d.Id).ToList();
                return new ExpectedDocumentResponse
                {
                    Id = i.Id,
                    Type = i.Type,
                    Description = i.Description,
                    Received = ids.Count > 0,
                    DocumentIds = ids
                };
            })
            .ToList();

        var received = expected.Count(e => e.Received);
        return new TaxDocumentMonthResponse
        {
            Month = month.ToString(),
            CurrentMonth = CurrentMonth.ToString(),
            Expected = expected,
            Documents = documents.Select(d => ToResponse(d, authors)).ToList(),
            ExpectedCount = expected.Count,
            ReceivedCount = received,
            MissingCount = expected.Count - received,
            Close = new MonthlyCloseResponse { Status = close?.Status ?? MonthlyCloseStatus.Pending, ChangedAt = close?.ChangedAt }
        };
    }

    private static TaxDocumentResponse ToResponse(TaxDocument d, Func<Guid?, TaxStatusAuthorResponse> author) => new()
    {
        Id = d.Id,
        Month = d.Month.ToString(),
        Type = d.Type,
        Description = d.Description,
        ChecklistItemId = d.ChecklistItemId,
        CampaignId = d.CampaignId,
        LotId = d.LotId,
        HasFile = d.HasFile,
        FileName = d.FileName,
        ContentType = d.ContentType,
        SizeBytes = d.SizeBytes,
        Status = d.Status,
        ReceivedBy = author(d.ReceivedByProfessionalId),
        ReceivedAt = d.CreatedAt,
        ReviewedAt = d.ReviewedAt
    };

    /// <summary>El nombre de quien cargó cada documento: el productor o un profesional (aunque ya no esté en el equipo).</summary>
    private async Task<Func<Guid?, TaxStatusAuthorResponse>> LoadAuthorsAsync(
        FarmAccess access, IReadOnlyList<TaxDocument> documents, CancellationToken cancellationToken)
    {
        var owner = access.Owner ?? await _producerRepository.GetByIdAsync(access.Farm.ProducerId, cancellationToken);
        var ownerName = owner != null ? $"{owner.FirstName} {owner.LastName}".Trim() : "Productor";

        var professionals = new Dictionary<Guid, Professional?>();
        foreach (var id in documents.Select(d => d.ReceivedByProfessionalId).OfType<Guid>().Distinct())
            professionals[id] = await _professionalRepository.GetByIdAcrossTenantsAsync(id, cancellationToken);

        return id =>
        {
            if (id == null) return new TaxStatusAuthorResponse { Name = ownerName };
            var p = professionals.GetValueOrDefault(id.Value);
            return new TaxStatusAuthorResponse
            {
                Name = p != null ? $"{p.FirstName} {p.LastName}".Trim() : "Profesional",
                Role = p?.Role
            };
        };
    }
}
