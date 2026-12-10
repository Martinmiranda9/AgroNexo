using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// El cierre del mes de un CUIT que lleva el contador: pendiente, en revisión o cerrado. Hay uno por CUIT y mes; un mes
/// sin registro está pendiente. Solo se cierra un mes que ya terminó, y con el mes cerrado sus documentos no cambian.
/// </summary>
public class MonthlyClose : BaseEntity, IAggregateRoot
{
    public Guid TaxEntityId { get; private set; }

    /// <summary>Primer día del mes.</summary>
    public DateOnly Period { get; private set; }

    public MonthlyCloseStatus Status { get; private set; }
    public DateTime ChangedAt { get; private set; }
    public Guid ChangedByProfessionalId { get; private set; }

    // Parameterless constructor for EF Core
    protected MonthlyClose()
    {
    }

    public MonthlyClose(Guid taxEntityId, TaxMonth month)
    {
        if (taxEntityId == Guid.Empty)
            throw new DomainValidationException(nameof(TaxEntityId), "El CUIT es obligatorio.");

        Id = Guid.NewGuid();
        TaxEntityId = taxEntityId;
        Period = month.FirstDay;
        Status = MonthlyCloseStatus.Pending;
        CreatedAt = DateTime.UtcNow;
    }

    public TaxMonth Month => TaxMonth.Of(Period);
    public bool IsClosed => Status == MonthlyCloseStatus.Closed;

    /// <summary>El contador lo pasa a pendiente, en revisión o cerrado (o lo reabre).</summary>
    public void ChangeStatus(MonthlyCloseStatus status, Guid accountantProfessionalId, TaxMonth currentMonth)
    {
        if (!Enum.IsDefined(status))
            throw new DomainValidationException(nameof(Status), "El estado del cierre no es válido.");
        if (Month > currentMonth)
            throw new DomainValidationException(nameof(Period), "Ese mes todavía no empezó.");
        if (status == MonthlyCloseStatus.Closed && Month >= currentMonth)
            throw new DomainValidationException(nameof(Status), "Solo se cierra un mes que ya terminó.");

        Status = status;
        ChangedAt = DateTime.UtcNow;
        ChangedByProfessionalId = accountantProfessionalId;
        MarkUpdated();
    }

    /// <summary>Corta los cambios a los documentos de un mes cerrado.</summary>
    public static void EnsureOpen(MonthlyClose? close)
    {
        if (close?.IsClosed == true)
            throw new DomainValidationException("Month", "El mes está cerrado. Reabrilo para cambiar sus documentos.");
    }
}
