using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Un documento del mes de un CUIT: una factura, una liquidación, un extracto. Lo sube el productor o el contador con
/// el archivo, o el contador lo marca como recibido sin archivo (lo recibió por otro lado). Después el contador lo
/// revisa. Puede cubrir uno de los documentos que se esperan ese mes y, si es de un lote o una campaña, decirlo.
/// </summary>
public class TaxDocument : BaseEntity, IAggregateRoot
{
    public const int DescriptionMaxLength = 200;

    public Guid TaxEntityId { get; private set; }

    /// <summary>El campo desde el que se cargó (la campaña y el lote, si vienen, son de este campo).</summary>
    public Guid FarmId { get; private set; }

    /// <summary>Primer día del mes al que pertenece.</summary>
    public DateOnly Period { get; private set; }

    public TaxDocumentType Type { get; private set; }
    public string? Description { get; private set; }

    /// <summary>Lo que se esperaba ese mes y este documento cubre.</summary>
    public Guid? ChecklistItemId { get; private set; }

    public Guid? CampaignId { get; private set; }
    public Guid? LotId { get; private set; }

    /// <summary>Dónde quedó el archivo en el almacenamiento; <c>null</c> si se marcó recibido sin archivo.</summary>
    public string? StorageKey { get; private set; }
    public string? FileName { get; private set; }
    public string? ContentType { get; private set; }
    public long? SizeBytes { get; private set; }

    public TaxDocumentStatus Status { get; private set; }

    /// <summary>Quién lo cargó; <c>null</c> si fue el productor.</summary>
    public Guid? ReceivedByProfessionalId { get; private set; }

    public DateTime? ReviewedAt { get; private set; }
    public Guid? ReviewedByProfessionalId { get; private set; }

    // Parameterless constructor for EF Core
    protected TaxDocument()
    {
    }

    private TaxDocument(
        Guid taxEntityId,
        Guid farmId,
        TaxMonth month,
        TaxDocumentType type,
        string? description,
        Guid? campaignId,
        Guid? lotId,
        Guid? receivedByProfessionalId)
    {
        if (taxEntityId == Guid.Empty)
            throw new DomainValidationException(nameof(TaxEntityId), "El CUIT es obligatorio.");
        if (farmId == Guid.Empty)
            throw new DomainValidationException(nameof(FarmId), "El campo es obligatorio.");
        if (!Enum.IsDefined(type))
            throw new DomainValidationException(nameof(Type), "El tipo de documento no es válido.");

        var trimmed = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        if (type == TaxDocumentType.Other && trimmed == null)
            throw new DomainValidationException(nameof(Description), "Escribí qué documento es.");
        if (trimmed is { Length: > DescriptionMaxLength })
            throw new DomainValidationException(nameof(Description), $"La descripción no puede superar los {DescriptionMaxLength} caracteres.");

        Id = Guid.NewGuid();
        TaxEntityId = taxEntityId;
        FarmId = farmId;
        Period = month.FirstDay;
        Type = type;
        Description = trimmed;
        CampaignId = campaignId;
        LotId = lotId;
        Status = TaxDocumentStatus.Received;
        ReceivedByProfessionalId = receivedByProfessionalId;
        CreatedAt = DateTime.UtcNow;
    }

    /// <summary>Un documento con su archivo, ya guardado en <paramref name="storageKey"/>.</summary>
    public static TaxDocument WithFile(
        Guid taxEntityId,
        Guid farmId,
        TaxMonth month,
        TaxDocumentType type,
        string? description,
        Guid? campaignId,
        Guid? lotId,
        Guid? receivedByProfessionalId,
        string storageKey,
        string? fileName,
        TaxDocumentFileFormat format,
        long sizeBytes)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            throw new DomainValidationException("File", "Falta el archivo.");
        if (sizeBytes <= 0 || sizeBytes > TaxDocumentFileRules.MaxBytes)
            throw new DomainValidationException("File", "El archivo no puede pasar de 10 MB.");

        return new TaxDocument(taxEntityId, farmId, month, type, description, campaignId, lotId, receivedByProfessionalId)
        {
            StorageKey = storageKey,
            FileName = TaxDocumentFileRules.CleanFileName(fileName, format),
            ContentType = format.ContentType,
            SizeBytes = sizeBytes
        };
    }

    /// <summary>El contador lo recibió por otro lado (papel, mail) y lo marca sin subir el archivo.</summary>
    public static TaxDocument ReceivedWithoutFile(
        Guid taxEntityId,
        Guid farmId,
        TaxMonth month,
        TaxDocumentType type,
        string? description,
        Guid? campaignId,
        Guid? lotId,
        Guid accountantProfessionalId) =>
        new(taxEntityId, farmId, month, type, description, campaignId, lotId, accountantProfessionalId);

    public bool HasFile => StorageKey != null;
    public bool IsReviewed => Status == TaxDocumentStatus.Reviewed;
    public TaxMonth Month => TaxMonth.Of(Period);

    /// <summary>Lo asigna a lo que se esperaba ese mes (del mismo CUIT y tipo).</summary>
    public void Cover(DocumentChecklistItem item)
    {
        ArgumentNullException.ThrowIfNull(item);
        if (item.TaxEntityId != TaxEntityId)
            throw new DomainValidationException(nameof(ChecklistItemId), "Lo esperado es de otro CUIT.");
        if (item.Type != Type)
            throw new DomainValidationException(nameof(ChecklistItemId), "Lo esperado es de otro tipo de documento.");
        if (!item.AppliesTo(Month))
            throw new DomainValidationException(nameof(ChecklistItemId), "Eso no se esperaba en este mes.");

        ChecklistItemId = item.Id;
    }

    public void MarkReviewed(Guid accountantProfessionalId)
    {
        Status = TaxDocumentStatus.Reviewed;
        ReviewedAt = DateTime.UtcNow;
        ReviewedByProfessionalId = accountantProfessionalId;
        MarkUpdated();
    }

    public void UndoReview()
    {
        Status = TaxDocumentStatus.Received;
        ReviewedAt = null;
        ReviewedByProfessionalId = null;
        MarkUpdated();
    }

    /// <summary>Un documento revisado no se borra: primero hay que sacarle la revisión.</summary>
    public void EnsureCanBeDeleted()
    {
        if (IsReviewed)
            throw new DomainValidationException(nameof(Status), "Un documento revisado no se puede borrar. Sacale la revisión primero.");
    }
}
