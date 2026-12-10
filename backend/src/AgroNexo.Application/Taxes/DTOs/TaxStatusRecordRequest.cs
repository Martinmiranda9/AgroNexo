using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>Una consulta del estado fiscal del CUIT, cargada a mano: SISA, RENSPA, domicilio electrónico y la fecha.</summary>
public class TaxStatusRecordRequest
{
    [Required(ErrorMessage = "El estado del SISA es obligatorio.")]
    public SisaStatus? SisaStatus { get; set; }

    [Required(ErrorMessage = "El estado del RENSPA es obligatorio.")]
    public RenspaStatus? RenspaStatus { get; set; }

    /// <summary>Si se revisó el domicilio fiscal electrónico en esa consulta.</summary>
    public bool ElectronicAddressChecked { get; set; }

    [Required(ErrorMessage = "La fecha de consulta es obligatoria.")]
    public DateOnly? CheckedOn { get; set; }
}
