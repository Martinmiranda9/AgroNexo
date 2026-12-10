using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>Una consulta del estado fiscal del CUIT, con quién la cargó.</summary>
public class TaxStatusRecordResponse
{
    public Guid Id { get; set; }
    public SisaStatus SisaStatus { get; set; }
    public RenspaStatus RenspaStatus { get; set; }
    public bool ElectronicAddressChecked { get; set; }
    public DateOnly CheckedOn { get; set; }
    public TaxStatusAuthorResponse RecordedBy { get; set; } = new();

    /// <summary>Cuándo se cargó en AgroNexo (UTC).</summary>
    public DateTime CreatedAt { get; set; }
}

/// <summary>Quién cargó la consulta: el productor dueño o un profesional (con su rol).</summary>
public class TaxStatusAuthorResponse
{
    public string Name { get; set; } = string.Empty;

    /// <summary>Rol del profesional; <c>null</c> si la cargó el productor.</summary>
    public ProfessionalRole? Role { get; set; }
}
