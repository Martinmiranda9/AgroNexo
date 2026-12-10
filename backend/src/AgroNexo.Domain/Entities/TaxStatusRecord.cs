using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Una consulta del estado fiscal de un CUIT que carga a mano el productor o el contador: SISA, RENSPA y si revisó el
/// domicilio fiscal electrónico, con la fecha en que lo consultó. No se corrige ni se borra: es el historial del CUIT y
/// la vigente es la de fecha de consulta más reciente.
/// </summary>
public class TaxStatusRecord : BaseEntity
{
    public Guid TaxEntityId { get; private set; }
    public SisaStatus SisaStatus { get; private set; }
    public RenspaStatus RenspaStatus { get; private set; }
    public bool ElectronicAddressChecked { get; private set; }

    /// <summary>El día en que se consultó (no el día en que se cargó).</summary>
    public DateOnly CheckedOn { get; private set; }

    /// <summary>Quién la cargó: el profesional del equipo o <c>null</c> si fue el productor dueño.</summary>
    public Guid? RecordedByProfessionalId { get; private set; }

    // Parameterless constructor for EF Core
    protected TaxStatusRecord()
    {
    }

    public TaxStatusRecord(
        Guid taxEntityId,
        SisaStatus sisaStatus,
        RenspaStatus renspaStatus,
        bool electronicAddressChecked,
        DateOnly checkedOn,
        DateOnly today,
        Guid? recordedByProfessionalId)
    {
        if (taxEntityId == Guid.Empty)
            throw new DomainValidationException(nameof(TaxEntityId), "El CUIT es obligatorio.");

        if (!Enum.IsDefined(sisaStatus))
            throw new DomainValidationException(nameof(SisaStatus), "El estado del SISA no es válido.");

        if (!Enum.IsDefined(renspaStatus))
            throw new DomainValidationException(nameof(RenspaStatus), "El estado del RENSPA no es válido.");

        if (checkedOn > today)
            throw new DomainValidationException(nameof(CheckedOn), "La fecha de consulta no puede ser posterior a hoy.");

        Id = Guid.NewGuid();
        TaxEntityId = taxEntityId;
        SisaStatus = sisaStatus;
        RenspaStatus = renspaStatus;
        ElectronicAddressChecked = electronicAddressChecked;
        CheckedOn = checkedOn;
        RecordedByProfessionalId = recordedByProfessionalId;
        CreatedAt = DateTime.UtcNow;
    }
}
