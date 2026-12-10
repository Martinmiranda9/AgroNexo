using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.Services;
using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.UseCases;

public interface IGetAccountantPortfolioUseCase
{
    /// <summary>La cartera del contador para un mes (<c>AAAA-MM</c>; sin mes, el anterior al en curso, que es el que se cierra).</summary>
    Task<AccountantPortfolioResponse> ExecuteAsync(string? month, string firebaseUid, CancellationToken cancellationToken = default);
}

/// <summary>
/// Cartera del contador (M14.5): cada CUIT de los campos activos donde es miembro, con el semáforo fiscal, los
/// documentos del mes, el próximo vencimiento y el cierre del mes; y los avisos ordenados: rojo fiscal, vencidos,
/// vencimientos de los próximos 7 días y documentos que faltan. Solo para profesionales con rol contador.
/// </summary>
public class GetAccountantPortfolioUseCase : IGetAccountantPortfolioUseCase
{
    public const string OnlyAccountantsMessage = "La cartera es para los contadores.";
    public const int ThisWeekDays = 7;

    private readonly IProfessionalRepository _professionalRepository;
    private readonly IFarmMemberRepository _farmMemberRepository;
    private readonly ITaxEntityRepository _taxEntityRepository;
    private readonly ITaxDeadlineRepository _deadlineRepository;
    private readonly ITaxDeadlineService _deadlineService;
    private readonly ITaxDocumentRepository _documentRepository;
    private readonly TimeProvider _clock;

    public GetAccountantPortfolioUseCase(
        IProfessionalRepository professionalRepository,
        IFarmMemberRepository farmMemberRepository,
        ITaxEntityRepository taxEntityRepository,
        ITaxDeadlineRepository deadlineRepository,
        ITaxDeadlineService deadlineService,
        ITaxDocumentRepository documentRepository,
        TimeProvider clock)
    {
        _professionalRepository = professionalRepository;
        _farmMemberRepository = farmMemberRepository;
        _taxEntityRepository = taxEntityRepository;
        _deadlineRepository = deadlineRepository;
        _deadlineService = deadlineService;
        _documentRepository = documentRepository;
        _clock = clock;
    }

    public async Task<AccountantPortfolioResponse> ExecuteAsync(string? month, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var professional = await _professionalRepository.GetByFirebaseUidAsync(firebaseUid, cancellationToken);
        if (professional?.Role != ProfessionalRole.Accountant)
            throw new UnauthorizedAccessException(OnlyAccountantsMessage);

        var today = FarmCalendar.Today(_clock);
        var currentMonth = TaxMonth.Of(today);
        var period = string.IsNullOrWhiteSpace(month) ? PreviousMonth(currentMonth) : TaxMonth.Parse(month);
        if (period > currentMonth)
            throw new DomainValidationException(nameof(month), "Ese mes todavía no empezó.");

        var response = new AccountantPortfolioResponse { Month = period.ToString(), CurrentMonth = currentMonth.ToString() };

        // Campos activos donde es miembro (los archivados cortan la participación).
        var farms = (await _farmMemberRepository.GetActiveByProfessionalAsync(professional.Id, cancellationToken))
            .Select(m => m.Farm!)
            .Where(f => !f.IsArchived)
            .DistinctBy(f => f.Id)
            .ToList();
        if (farms.Count == 0)
            return response;

        var farmsById = farms.ToDictionary(f => f.Id);
        var links = await _taxEntityRepository.GetFarmLinksAsync(farmsById.Keys.ToList(), cancellationToken);
        var byTaxEntity = links
            .GroupBy(l => l.TaxEntityId)
            .Select(g => (TaxEntity: g.First().TaxEntity!, Farms: g.Select(l => farmsById[l.FarmId]).OrderBy(f => f.Name).ToList()))
            .ToList();
        if (byTaxEntity.Count == 0)
            return response;

        var ids = byTaxEntity.Select(t => t.TaxEntity.Id).ToList();
        var producerNames = await _taxEntityRepository.GetProducerNamesAsync(byTaxEntity.Select(t => t.TaxEntity.ProducerId).Distinct().ToList(), cancellationToken);
        var statuses = await _taxEntityRepository.GetLatestStatusesAsync(ids, cancellationToken);

        var horizon = today.AddDays(ManageTaxDeadlinesUseCase.DefaultHorizonDays);
        await _deadlineService.EnsureGeneratedAsync(ids, horizon, cancellationToken);
        var deadlines = (await _deadlineRepository.GetDeadlinesAsync(ids, today, horizon, cancellationToken))
            .Where(d => d.IsPending)
            .ToLookup(d => d.TaxEntityId);

        var checklists = (await _documentRepository.GetChecklistsAsync(ids, cancellationToken))
            .Where(i => i.AppliesTo(period))
            .ToLookup(i => i.TaxEntityId);
        var coveredItems = (await _documentRepository.GetDocumentsAsync(ids, period.FirstDay, cancellationToken))
            .Select(d => d.ChecklistItemId)
            .OfType<Guid>()
            .ToHashSet();
        var closes = await _documentRepository.GetClosesAsync(ids, period.FirstDay, cancellationToken);

        foreach (var (taxEntity, taxFarms) in byTaxEntity)
        {
            var record = statuses.GetValueOrDefault(taxEntity.Id);
            var evaluation = TaxStatusEvaluator.Evaluate(record, today);
            var expected = checklists[taxEntity.Id].ToList();
            var received = expected.Count(i => coveredItems.Contains(i.Id));
            var pending = deadlines[taxEntity.Id].OrderBy(d => d.DueOn).ToList();
            var closeStatus = closes.GetValueOrDefault(taxEntity.Id)?.Status ?? MonthlyCloseStatus.Pending;

            var row = new PortfolioRowResponse
            {
                TaxEntityId = taxEntity.Id,
                Cuit = CuitRules.Format(taxEntity.Cuit),
                LegalName = taxEntity.LegalName,
                ProducerName = producerNames.GetValueOrDefault(taxEntity.ProducerId) ?? "Productor",
                Farms = taxFarms.Select(f => new PortfolioFarmResponse { FarmId = f.Id, Name = f.Name }).ToList(),
                Light = evaluation.Light,
                Reasons = evaluation.Reasons.ToList(),
                DaysSinceCheck = record != null ? today.DayNumber - record.CheckedOn.DayNumber : null,
                ExpectedCount = expected.Count,
                ReceivedCount = received,
                MissingCount = expected.Count - received,
                NextDeadline = pending.Count > 0 ? ToDeadline(pending[0], today) : null,
                OverdueCount = pending.Count(d => d.IsOverdue(today)),
                DueThisWeekCount = pending.Count(d => !d.IsOverdue(today) && d.DueOn.DayNumber - today.DayNumber <= ThisWeekDays),
                CloseStatus = closeStatus
            };
            response.Rows.Add(row);

            var firstFarm = taxFarms[0];
            PortfolioAlertResponse Alert(PortfolioAlertKind kind) => new()
            {
                Kind = kind,
                TaxEntityId = taxEntity.Id,
                Cuit = row.Cuit,
                LegalName = row.LegalName,
                FarmId = firstFarm.Id,
                FarmName = firstFarm.Name
            };

            if (evaluation.Light == TaxTrafficLight.Red)
            {
                var alert = Alert(PortfolioAlertKind.FiscalRed);
                alert.Reasons = row.Reasons;
                response.Alerts.Add(alert);
            }

            foreach (var deadline in pending.Where(d => d.DueOn.DayNumber - today.DayNumber <= ThisWeekDays))
            {
                var alert = Alert(deadline.IsOverdue(today) ? PortfolioAlertKind.DeadlineOverdue : PortfolioAlertKind.DeadlineThisWeek);
                alert.Deadline = ToDeadline(deadline, today);
                response.Alerts.Add(alert);
            }

            if (row.MissingCount > 0 && closeStatus != MonthlyCloseStatus.Closed)
            {
                var alert = Alert(PortfolioAlertKind.MissingDocuments);
                alert.MissingCount = row.MissingCount;
                response.Alerts.Add(alert);
            }
        }

        response.Rows = response.Rows
            .OrderByDescending(r => LightRank(r.Light))
            .ThenBy(r => r.LegalName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
        response.Alerts = response.Alerts
            .OrderBy(a => a.Kind)
            .ThenBy(a => a.Deadline?.DueOn ?? DateOnly.MaxValue)
            .ThenBy(a => a.LegalName, StringComparer.CurrentCultureIgnoreCase)
            .ToList();
        response.Summary = new PortfolioSummaryResponse
        {
            TaxEntityCount = response.Rows.Count,
            RedCount = response.Rows.Count(r => r.Light == TaxTrafficLight.Red),
            OrangeCount = response.Rows.Count(r => r.Light == TaxTrafficLight.Orange),
            OverdueCount = response.Rows.Sum(r => r.OverdueCount),
            DueThisWeekCount = response.Rows.Sum(r => r.DueThisWeekCount),
            MissingDocumentCount = response.Rows.Sum(r => r.MissingCount),
            ClosedCount = response.Rows.Count(r => r.CloseStatus == MonthlyCloseStatus.Closed)
        };

        return response;
    }

    private static TaxMonth PreviousMonth(TaxMonth month) =>
        month.Month == 1 ? new TaxMonth(month.Year - 1, 12) : new TaxMonth(month.Year, month.Month - 1);

    private static int LightRank(TaxTrafficLight light) => light switch
    {
        TaxTrafficLight.Red => 2,
        TaxTrafficLight.Orange => 1,
        _ => 0
    };

    private static PortfolioDeadlineResponse ToDeadline(TaxDeadline deadline, DateOnly today) => new()
    {
        Id = deadline.Id,
        Kind = deadline.Kind,
        Title = deadline.Title,
        DueOn = deadline.DueOn,
        DaysUntilDue = deadline.DueOn.DayNumber - today.DayNumber,
        IsOverdue = deadline.IsOverdue(today)
    };
}
