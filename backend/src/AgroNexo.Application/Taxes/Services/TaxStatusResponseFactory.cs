using AgroNexo.Application.Farms.Services;
using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Taxes.Services;

/// <summary>Arma las consultas del estado fiscal y el semáforo con los nombres de quienes las cargaron.</summary>
public interface ITaxStatusResponseFactory
{
    Task<IReadOnlyList<TaxStatusRecordResponse>> ToResponsesAsync(
        IReadOnlyList<TaxStatusRecord> records, FarmAccess access, CancellationToken cancellationToken = default);

    /// <summary>El semáforo de cada CUIT a partir de su consulta vigente (sin consulta, rojo por nunca consultado).</summary>
    Task<IReadOnlyDictionary<Guid, TaxStatusSummaryResponse>> SummariesAsync(
        IReadOnlyCollection<Guid> taxEntityIds, FarmAccess access, CancellationToken cancellationToken = default);
}

public class TaxStatusResponseFactory : ITaxStatusResponseFactory
{
    private readonly ITaxEntityRepository _taxEntityRepository;
    private readonly IProducerRepository _producerRepository;
    private readonly IProfessionalRepository _professionalRepository;
    private readonly TimeProvider _clock;

    public TaxStatusResponseFactory(
        ITaxEntityRepository taxEntityRepository,
        IProducerRepository producerRepository,
        IProfessionalRepository professionalRepository,
        TimeProvider clock)
    {
        _taxEntityRepository = taxEntityRepository;
        _producerRepository = producerRepository;
        _professionalRepository = professionalRepository;
        _clock = clock;
    }

    public async Task<IReadOnlyList<TaxStatusRecordResponse>> ToResponsesAsync(
        IReadOnlyList<TaxStatusRecord> records, FarmAccess access, CancellationToken cancellationToken = default)
    {
        var authors = await LoadAuthorsAsync(records, access, cancellationToken);
        return records.Select(r => ToResponse(r, authors)).ToList();
    }

    public async Task<IReadOnlyDictionary<Guid, TaxStatusSummaryResponse>> SummariesAsync(
        IReadOnlyCollection<Guid> taxEntityIds, FarmAccess access, CancellationToken cancellationToken = default)
    {
        var latest = await _taxEntityRepository.GetLatestStatusesAsync(taxEntityIds, cancellationToken);
        var authors = await LoadAuthorsAsync(latest.Values.ToList(), access, cancellationToken);
        var today = FarmCalendar.Today(_clock);

        return taxEntityIds.Distinct().ToDictionary(id => id, id =>
        {
            var record = latest.GetValueOrDefault(id);
            var evaluation = TaxStatusEvaluator.Evaluate(record, today);
            return new TaxStatusSummaryResponse
            {
                Light = evaluation.Light,
                Reasons = evaluation.Reasons.ToList(),
                Latest = record != null ? ToResponse(record, authors) : null,
                DaysSinceCheck = record != null ? today.DayNumber - record.CheckedOn.DayNumber : null
            };
        });
    }

    private static TaxStatusRecordResponse ToResponse(TaxStatusRecord record, Authors authors) => new()
    {
        Id = record.Id,
        SisaStatus = record.SisaStatus,
        RenspaStatus = record.RenspaStatus,
        ElectronicAddressChecked = record.ElectronicAddressChecked,
        CheckedOn = record.CheckedOn,
        RecordedBy = authors.Resolve(record.RecordedByProfessionalId),
        CreatedAt = record.CreatedAt
    };

    private async Task<Authors> LoadAuthorsAsync(
        IReadOnlyCollection<TaxStatusRecord> records, FarmAccess access, CancellationToken cancellationToken)
    {
        var owner = access.Owner ?? await _producerRepository.GetByIdAsync(access.Farm.ProducerId, cancellationToken);
        var ownerName = owner != null ? $"{owner.FirstName} {owner.LastName}".Trim() : "Productor";

        // Pueden haber dejado el equipo: se buscan por id, aunque sean de otro tenant.
        var professionals = new Dictionary<Guid, Professional?>();
        foreach (var id in records.Select(r => r.RecordedByProfessionalId).OfType<Guid>().Distinct())
            professionals[id] = await _professionalRepository.GetByIdAcrossTenantsAsync(id, cancellationToken);

        return new Authors(ownerName, professionals);
    }

    private sealed record Authors(string OwnerName, IReadOnlyDictionary<Guid, Professional?> Professionals)
    {
        public TaxStatusAuthorResponse Resolve(Guid? professionalId)
        {
            if (professionalId == null)
                return new TaxStatusAuthorResponse { Name = OwnerName };

            var professional = Professionals.GetValueOrDefault(professionalId.Value);
            return new TaxStatusAuthorResponse
            {
                Name = professional != null ? $"{professional.FirstName} {professional.LastName}".Trim() : "Profesional",
                Role = professional?.Role
            };
        }
    }
}
