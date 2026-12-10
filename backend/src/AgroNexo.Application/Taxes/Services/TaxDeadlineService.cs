using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.Services;

/// <summary>
/// Genera los vencimientos que faltan a partir de las plantillas y los arma para mostrar. Lo usan la solapa del campo
/// y la cartera del contador.
/// </summary>
public interface ITaxDeadlineService
{
    /// <summary>
    /// Crea (y guarda) los vencimientos que las plantillas activas de esos CUIT todavía no generaron hasta un día. No
    /// duplica: una plantilla tiene un solo vencimiento por fecha.
    /// </summary>
    Task EnsureGeneratedAsync(IReadOnlyCollection<Guid> taxEntityIds, DateOnly until, CancellationToken cancellationToken = default);

    TaxDeadlineResponse ToResponse(TaxDeadline deadline, DateOnly today);
}

public class TaxDeadlineService : ITaxDeadlineService
{
    /// <summary>Hasta cuánto adelante se generan vencimientos como mucho.</summary>
    public const int MaxHorizonDays = 400;

    private readonly ITaxDeadlineRepository _deadlineRepository;
    private readonly IUnitOfWork _unitOfWork;

    public TaxDeadlineService(ITaxDeadlineRepository deadlineRepository, IUnitOfWork unitOfWork)
    {
        _deadlineRepository = deadlineRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task EnsureGeneratedAsync(IReadOnlyCollection<Guid> taxEntityIds, DateOnly until, CancellationToken cancellationToken = default)
    {
        var templates = await _deadlineRepository.GetActiveTemplatesAsync(taxEntityIds, cancellationToken);
        if (templates.Count == 0)
            return;

        var from = templates.Min(t => t.StartsOn);
        var generated = await _deadlineRepository.GetGeneratedDatesAsync(templates.Select(t => t.Id).ToList(), from, cancellationToken);

        var missing = new List<TaxDeadline>();
        foreach (var template in templates)
        {
            var existing = generated[template.Id].ToHashSet();
            missing.AddRange(template
                .OccurrencesBetween(template.StartsOn, until)
                .Where(date => !existing.Contains(date))
                .Select(date => new TaxDeadline(template, date)));
        }

        if (missing.Count == 0)
            return;

        await _deadlineRepository.AddDeadlinesAsync(missing, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public TaxDeadlineResponse ToResponse(TaxDeadline deadline, DateOnly today) => new()
    {
        Id = deadline.Id,
        TemplateId = deadline.TemplateId,
        TaxEntityId = deadline.TaxEntityId,
        Kind = deadline.Kind,
        Title = deadline.Title,
        DueOn = deadline.DueOn,
        Status = deadline.Status,
        DaysUntilDue = deadline.DueOn.DayNumber - today.DayNumber,
        IsOverdue = deadline.IsOverdue(today),
        IsDueSoon = deadline.IsDueSoon(today)
    };
}
