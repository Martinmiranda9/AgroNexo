using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Plantilla de un vencimiento de un CUIT que crea el contador o el productor: qué vence, cada cuánto (todos los meses
/// el día X, una vez por año en una fecha o una sola vez) y con cuántos días de anticipación se avisa. De la plantilla
/// salen los vencimientos (<see cref="TaxDeadline"/>). Va aparte de las tareas del campo porque es del CUIT.
/// </summary>
public class TaxDeadlineTemplate : BaseEntity, IAggregateRoot
{
    public const int TitleMaxLength = 100;
    public const int MaxNoticeDays = 60;

    public Guid TaxEntityId { get; private set; }
    public TaxDeadlineKind Kind { get; private set; }

    /// <summary>Nombre propio del vencimiento; obligatorio cuando el tipo es "Otro".</summary>
    public string? Title { get; private set; }

    public TaxDeadlineRecurrence Recurrence { get; private set; }

    /// <summary>Día del mes (1 a 31) para los mensuales y anuales; en un mes más corto cae el último día.</summary>
    public int? DayOfMonth { get; private set; }

    /// <summary>Mes (1 a 12) de los anuales.</summary>
    public int? Month { get; private set; }

    /// <summary>La fecha de los de una sola vez.</summary>
    public DateOnly? OnceDate { get; private set; }

    /// <summary>Con cuántos días de anticipación se avisa.</summary>
    public int NoticeDays { get; private set; }

    /// <summary>Desde cuándo genera vencimientos (el día en que se creó o se corrigió).</summary>
    public DateOnly StartsOn { get; private set; }

    public bool IsActive { get; private set; } = true;

    // Parameterless constructor for EF Core
    protected TaxDeadlineTemplate()
    {
    }

    public TaxDeadlineTemplate(
        Guid taxEntityId,
        TaxDeadlineKind kind,
        string? title,
        TaxDeadlineRecurrence recurrence,
        int? dayOfMonth,
        int? month,
        DateOnly? onceDate,
        int noticeDays,
        DateOnly today)
    {
        if (taxEntityId == Guid.Empty)
            throw new DomainValidationException(nameof(TaxEntityId), "El CUIT es obligatorio.");

        Id = Guid.NewGuid();
        TaxEntityId = taxEntityId;
        Apply(kind, title, recurrence, dayOfMonth, month, onceDate, noticeDays);
        StartsOn = today;
        CreatedAt = DateTime.UtcNow;
    }

    /// <summary>Corrige la plantilla: desde hoy genera con la definición nueva.</summary>
    public void Update(
        TaxDeadlineKind kind,
        string? title,
        TaxDeadlineRecurrence recurrence,
        int? dayOfMonth,
        int? month,
        DateOnly? onceDate,
        int noticeDays,
        DateOnly today)
    {
        Apply(kind, title, recurrence, dayOfMonth, month, onceDate, noticeDays);
        StartsOn = today;
        MarkUpdated();
    }

    /// <summary>Deja de generar vencimientos; los ya presentados o pagados quedan en el historial.</summary>
    public void Deactivate()
    {
        IsActive = false;
        MarkUpdated();
    }

    /// <summary>Las fechas en que vence entre dos días (incluidos), nunca antes de <see cref="StartsOn"/>.</summary>
    public IReadOnlyList<DateOnly> OccurrencesBetween(DateOnly from, DateOnly to)
    {
        var dates = new List<DateOnly>();
        if (!IsActive) return dates;

        var start = from > StartsOn ? from : StartsOn;
        if (start > to) return dates;

        switch (Recurrence)
        {
            case TaxDeadlineRecurrence.Once:
                if (OnceDate >= start && OnceDate <= to) dates.Add(OnceDate!.Value);
                break;

            case TaxDeadlineRecurrence.Monthly:
                for (var cursor = new DateOnly(start.Year, start.Month, 1); cursor <= to; cursor = cursor.AddMonths(1))
                {
                    var due = ClampDay(cursor.Year, cursor.Month, DayOfMonth!.Value);
                    if (due >= start && due <= to) dates.Add(due);
                }
                break;

            case TaxDeadlineRecurrence.Yearly:
                for (var year = start.Year; year <= to.Year; year++)
                {
                    var due = ClampDay(year, Month!.Value, DayOfMonth!.Value);
                    if (due >= start && due <= to) dates.Add(due);
                }
                break;
        }

        return dates;
    }

    private static DateOnly ClampDay(int year, int month, int day) =>
        new(year, month, Math.Min(day, DateTime.DaysInMonth(year, month)));

    private void Apply(
        TaxDeadlineKind kind,
        string? title,
        TaxDeadlineRecurrence recurrence,
        int? dayOfMonth,
        int? month,
        DateOnly? onceDate,
        int noticeDays)
    {
        if (!Enum.IsDefined(kind))
            throw new DomainValidationException(nameof(Kind), "El tipo de vencimiento no es válido.");

        if (!Enum.IsDefined(recurrence))
            throw new DomainValidationException(nameof(Recurrence), "La repetición no es válida.");

        var trimmedTitle = string.IsNullOrWhiteSpace(title) ? null : title.Trim();
        if (kind == TaxDeadlineKind.Other && trimmedTitle == null)
            throw new DomainValidationException(nameof(Title), "Escribí qué vence.");

        if (trimmedTitle is { Length: > TitleMaxLength })
            throw new DomainValidationException(nameof(Title), $"El nombre no puede superar los {TitleMaxLength} caracteres.");

        if (noticeDays < 0 || noticeDays > MaxNoticeDays)
            throw new DomainValidationException(nameof(NoticeDays), $"El aviso va de 0 a {MaxNoticeDays} días antes.");

        if (recurrence != TaxDeadlineRecurrence.Once && dayOfMonth is not (>= 1 and <= 31))
            throw new DomainValidationException(nameof(DayOfMonth), "El día del mes va de 1 a 31.");

        if (recurrence == TaxDeadlineRecurrence.Yearly && month is not (>= 1 and <= 12))
            throw new DomainValidationException(nameof(Month), "Elegí el mes del vencimiento anual.");

        if (recurrence == TaxDeadlineRecurrence.Once && onceDate == null)
            throw new DomainValidationException(nameof(OnceDate), "Elegí la fecha del vencimiento.");

        Kind = kind;
        Title = trimmedTitle;
        Recurrence = recurrence;
        DayOfMonth = recurrence == TaxDeadlineRecurrence.Once ? null : dayOfMonth;
        Month = recurrence == TaxDeadlineRecurrence.Yearly ? month : null;
        OnceDate = recurrence == TaxDeadlineRecurrence.Once ? onceDate : null;
        NoticeDays = noticeDays;
    }
}
