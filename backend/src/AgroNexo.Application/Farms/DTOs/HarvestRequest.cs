using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Cosecha de un cultivo cargada a mano: hectáreas (sin dato, las planificadas), la producción en kg totales o en kg/ha
/// (una de las dos), la humedad y la fecha. Reemplaza lo que sumen las órdenes de cosecha.
/// </summary>
public class HarvestRequest
{
    [Range(0.01, 1_000_000, ErrorMessage = "Las hectáreas cosechadas tienen que ser mayores a cero.")]
    public decimal? HarvestedHectares { get; set; }

    [Range(0.01, 1_000_000_000, ErrorMessage = "La producción tiene que ser mayor a cero.")]
    public decimal? TotalYieldKg { get; set; }

    [Range(0.01, 100_000, ErrorMessage = "El rinde tiene que ser mayor a cero.")]
    public decimal? YieldKgPerHa { get; set; }

    [Range(0, 100, ErrorMessage = "La humedad va de 0 a 100 %.")]
    public decimal? MoisturePercent { get; set; }

    [Required(ErrorMessage = "La fecha de cosecha es obligatoria.")]
    public DateOnly? HarvestedOn { get; set; }
}
