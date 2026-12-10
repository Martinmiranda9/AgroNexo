using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Un vencimiento concreto de un CUIT, generado por una plantilla: qué vence, cuándo y si está pendiente, presentado o
/// pagado. Guarda copia del tipo, el nombre y el aviso para que el historial no cambie si se corrige la plantilla.
/// </summary>
public class TaxDeadline : BaseEntity
{
    public Guid TemplateId { get; private set; }
    public Guid TaxEntityId { get; private set; }
    public TaxDeadlineKind Kind { get; private set; }
    public string? Title { get; private set; }
    public DateOnly DueOn { get; private set; }
    public int NoticeDays { get; private set; }
    public TaxDeadlineStatus Status { get; private set; }

    /// <summary>Cuándo se marcó como presentado o pagado (UTC).</summary>
    public DateTime? StatusChangedAt { get; private set; }

    /// <summary>Quién cambió el estado; <c>null</c> si fue el productor o nunca cambió.</summary>
    public Guid? StatusChangedByProfessionalId { get; private set; }

    // Parameterless constructor for EF Core
    protected TaxDeadline()
    {
    }

    public TaxDeadline(TaxDeadlineTemplate template, DateOnly dueOn)
    {
        ArgumentNullException.ThrowIfNull(template);

        Id = Guid.NewGuid();
        TemplateId = template.Id;
        TaxEntityId = template.TaxEntityId;
        Kind = template.Kind;
        Title = template.Title;
        DueOn = dueOn;
        NoticeDays = template.NoticeDays;
        Status = TaxDeadlineStatus.Pending;
        CreatedAt = DateTime.UtcNow;
    }

    public bool IsPending => Status == TaxDeadlineStatus.Pending;

    /// <summary>Pendiente y con la fecha ya pasada.</summary>
    public bool IsOverdue(DateOnly today) => IsPending && DueOn < today;

    /// <summary>Pendiente, sin vencer y dentro de los días de aviso.</summary>
    public bool IsDueSoon(DateOnly today) =>
        IsPending && DueOn >= today && DueOn.DayNumber - today.DayNumber <= NoticeDays;

    public void ChangeStatus(TaxDeadlineStatus status, Guid? professionalId)
    {
        if (!Enum.IsDefined(status))
            throw new DomainValidationException(nameof(Status), "El estado del vencimiento no es válido.");

        Status = status;
        StatusChangedAt = DateTime.UtcNow;
        StatusChangedByProfessionalId = professionalId;
        MarkUpdated();
    }
}
