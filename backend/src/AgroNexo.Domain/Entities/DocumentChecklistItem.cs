using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Algo que el contador espera recibir todos los meses de un CUIT (por ejemplo, el extracto de un banco). Rige desde el
/// mes en que se carga y, si se saca, hasta el mes anterior al que se sacó: los meses ya pasados no cambian.
/// </summary>
public class DocumentChecklistItem : BaseEntity, IAggregateRoot
{
    public const int DescriptionMaxLength = 100;

    public Guid TaxEntityId { get; private set; }
    public TaxDocumentType Type { get; private set; }

    /// <summary>Qué es en concreto; obligatorio cuando el tipo es "Otro".</summary>
    public string? Description { get; private set; }

    /// <summary>Primer día del primer mes en que se espera.</summary>
    public DateOnly FromPeriod { get; private set; }

    /// <summary>Primer día del primer mes en que ya no se espera; <c>null</c> mientras siga.</summary>
    public DateOnly? UntilPeriod { get; private set; }

    // Parameterless constructor for EF Core
    protected DocumentChecklistItem()
    {
    }

    public DocumentChecklistItem(Guid taxEntityId, TaxDocumentType type, string? description, TaxMonth currentMonth)
    {
        if (taxEntityId == Guid.Empty)
            throw new DomainValidationException(nameof(TaxEntityId), "El CUIT es obligatorio.");

        Id = Guid.NewGuid();
        TaxEntityId = taxEntityId;
        Apply(type, description);
        FromPeriod = currentMonth.FirstDay;
        CreatedAt = DateTime.UtcNow;
    }

    public bool IsActive => UntilPeriod == null;

    /// <summary>Si se espera en ese mes.</summary>
    public bool AppliesTo(TaxMonth month) =>
        month.FirstDay >= FromPeriod && (UntilPeriod == null || month.FirstDay < UntilPeriod);

    public void Update(TaxDocumentType type, string? description)
    {
        Apply(type, description);
        MarkUpdated();
    }

    /// <summary>Deja de esperarse desde este mes.</summary>
    public void Remove(TaxMonth currentMonth)
    {
        if (!IsActive) return;
        UntilPeriod = currentMonth.FirstDay > FromPeriod ? currentMonth.FirstDay : FromPeriod;
        MarkUpdated();
    }

    private void Apply(TaxDocumentType type, string? description)
    {
        if (!Enum.IsDefined(type))
            throw new DomainValidationException(nameof(Type), "El tipo de documento no es válido.");

        var trimmed = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        if (type == TaxDocumentType.Other && trimmed == null)
            throw new DomainValidationException(nameof(Description), "Escribí qué documento se espera.");
        if (trimmed is { Length: > DescriptionMaxLength })
            throw new DomainValidationException(nameof(Description), $"La descripción no puede superar los {DescriptionMaxLength} caracteres.");

        Type = type;
        Description = trimmed;
    }
}
