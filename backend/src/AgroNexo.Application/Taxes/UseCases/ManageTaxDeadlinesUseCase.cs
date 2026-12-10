using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.Services;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.UseCases;

public interface IManageTaxDeadlinesUseCase
{
    Task<IReadOnlyList<TaxDeadlineTemplateResponse>> ListTemplatesAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default);

    Task<TaxDeadlineTemplateResponse> CreateTemplateAsync(Guid farmId, Guid taxEntityId, TaxDeadlineTemplateRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Corrige la plantilla: los pendientes de hoy en adelante se rehacen con la definición nueva.</summary>
    Task<TaxDeadlineTemplateResponse> UpdateTemplateAsync(Guid farmId, Guid taxEntityId, Guid templateId, TaxDeadlineTemplateRequest request, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Borra la plantilla y sus pendientes de hoy en adelante; lo ya presentado, pagado o vencido queda.</summary>
    Task DeleteTemplateAsync(Guid farmId, Guid taxEntityId, Guid templateId, string firebaseUid, CancellationToken cancellationToken = default);

    /// <summary>Vencimientos del rango más los pendientes ya vencidos, por fecha.</summary>
    Task<IReadOnlyList<TaxDeadlineResponse>> ListDeadlinesAsync(Guid farmId, Guid taxEntityId, TaxDeadlineFilterRequest filter, string firebaseUid, CancellationToken cancellationToken = default);

    Task<TaxDeadlineResponse> ChangeStatusAsync(Guid farmId, Guid taxEntityId, Guid deadlineId, UpdateTaxDeadlineStatusRequest request, string firebaseUid, CancellationToken cancellationToken = default);
}

/// <summary>
/// Vencimientos de un CUIT del campo (M14.3): plantillas que se repiten (mensual el día X, anual en una fecha o una
/// sola vez) y los vencimientos que generan, con estado pendiente, presentado o pagado. Los ven y los cargan el
/// productor dueño y el contador del equipo; con el campo archivado, solo lectura.
/// </summary>
public class ManageTaxDeadlinesUseCase : IManageTaxDeadlinesUseCase
{
    public const int DefaultNoticeDays = 7;

    /// <summary>Hasta cuánto adelante se generan y se listan los vencimientos si no se pide un rango.</summary>
    public const int DefaultHorizonDays = 90;

    private readonly ITaxDataAccess _taxDataAccess;
    private readonly ITaxDeadlineRepository _deadlineRepository;
    private readonly ITaxDeadlineService _deadlineService;
    private readonly IUnitOfWork _unitOfWork;
    private readonly TimeProvider _clock;

    public ManageTaxDeadlinesUseCase(
        ITaxDataAccess taxDataAccess,
        ITaxDeadlineRepository deadlineRepository,
        ITaxDeadlineService deadlineService,
        IUnitOfWork unitOfWork,
        TimeProvider clock)
    {
        _taxDataAccess = taxDataAccess;
        _deadlineRepository = deadlineRepository;
        _deadlineService = deadlineService;
        _unitOfWork = unitOfWork;
        _clock = clock;
    }

    public async Task<IReadOnlyList<TaxDeadlineTemplateResponse>> ListTemplatesAsync(Guid farmId, Guid taxEntityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await _taxDataAccess.GetReadScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        var templates = await _deadlineRepository.GetActiveTemplatesAsync(new[] { taxEntityId }, cancellationToken);
        return templates.Select(ToResponse).ToList();
    }

    public async Task<TaxDeadlineTemplateResponse> CreateTemplateAsync(Guid farmId, Guid taxEntityId, TaxDeadlineTemplateRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);

        var today = FarmCalendar.Today(_clock);
        var template = new TaxDeadlineTemplate(
            taxEntityId, request.Kind!.Value, request.Title, request.Recurrence!.Value, request.DayOfMonth,
            request.Month, request.OnceDate, request.NoticeDays ?? DefaultNoticeDays, today);

        await _deadlineRepository.AddTemplateAsync(template, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        await _deadlineService.EnsureGeneratedAsync(new[] { taxEntityId }, today.AddDays(DefaultHorizonDays), cancellationToken);

        return ToResponse(template);
    }

    public async Task<TaxDeadlineTemplateResponse> UpdateTemplateAsync(Guid farmId, Guid taxEntityId, Guid templateId, TaxDeadlineTemplateRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);

        var template = await GetTemplateAsync(taxEntityId, templateId, cancellationToken);
        var today = FarmCalendar.Today(_clock);

        template.Update(
            request.Kind!.Value, request.Title, request.Recurrence!.Value, request.DayOfMonth, request.Month,
            request.OnceDate, request.NoticeDays ?? DefaultNoticeDays, today);

        // Primero se guardan las bajas: recién ahí se sabe qué fechas quedan ocupadas (lo presentado o pagado).
        await _deadlineRepository.RemovePendingFromAsync(template.Id, today, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
        await _deadlineService.EnsureGeneratedAsync(new[] { taxEntityId }, today.AddDays(DefaultHorizonDays), cancellationToken);

        return ToResponse(template);
    }

    public async Task DeleteTemplateAsync(Guid farmId, Guid taxEntityId, Guid templateId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);

        var template = await GetTemplateAsync(taxEntityId, templateId, cancellationToken);
        template.Deactivate();
        await _deadlineRepository.RemovePendingFromAsync(template.Id, FarmCalendar.Today(_clock), cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TaxDeadlineResponse>> ListDeadlinesAsync(Guid farmId, Guid taxEntityId, TaxDeadlineFilterRequest filter, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var scope = await _taxDataAccess.GetReadScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);

        var today = FarmCalendar.Today(_clock);
        var from = filter?.From ?? new DateOnly(today.Year, today.Month, 1);
        var to = filter?.To ?? today.AddDays(DefaultHorizonDays);
        if (to < from)
            throw new DomainValidationException(nameof(filter.To), "La fecha hasta no puede ser anterior a la fecha desde.");

        var maxTo = today.AddDays(TaxDeadlineService.MaxHorizonDays);
        if (to > maxTo) to = maxTo;

        // Un campo archivado no genera vencimientos nuevos: se ve lo que había.
        if (!scope.Access.Farm.IsArchived)
            await _deadlineService.EnsureGeneratedAsync(new[] { taxEntityId }, to, cancellationToken);

        var deadlines = await _deadlineRepository.GetDeadlinesAsync(new[] { taxEntityId }, from, to, cancellationToken);
        return deadlines.Select(d => _deadlineService.ToResponse(d, today)).ToList();
    }

    public async Task<TaxDeadlineResponse> ChangeStatusAsync(Guid farmId, Guid taxEntityId, Guid deadlineId, UpdateTaxDeadlineStatusRequest request, string firebaseUid, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        var scope = await _taxDataAccess.GetEditScopeAsync(farmId, taxEntityId, firebaseUid, cancellationToken);

        var deadline = await _deadlineRepository.GetDeadlineAsync(taxEntityId, deadlineId, cancellationToken)
            ?? throw new EntityNotFoundException("Vencimiento", deadlineId);

        deadline.ChangeStatus(request.Status!.Value, scope.Access.Professional?.Id);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return _deadlineService.ToResponse(deadline, FarmCalendar.Today(_clock));
    }

    private async Task<TaxDeadlineTemplate> GetTemplateAsync(Guid taxEntityId, Guid templateId, CancellationToken cancellationToken) =>
        await _deadlineRepository.GetTemplateAsync(taxEntityId, templateId, cancellationToken)
            ?? throw new EntityNotFoundException("Vencimiento", templateId);

    private static TaxDeadlineTemplateResponse ToResponse(TaxDeadlineTemplate template) => new()
    {
        Id = template.Id,
        Kind = template.Kind,
        Title = template.Title,
        Recurrence = template.Recurrence,
        DayOfMonth = template.DayOfMonth,
        Month = template.Month,
        OnceDate = template.OnceDate,
        NoticeDays = template.NoticeDays
    };
}
