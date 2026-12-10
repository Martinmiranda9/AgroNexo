using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Plan de un cultivo en un lote para la campaña: qué se siembra, de primera o de segunda, con qué variedad y densidad,
/// sobre cuántas hectáreas y para cuándo. Describe el plan completo; sin hectáreas, se toman las del lote.
/// </summary>
public class CampaignPlanEntryRequest
{
    [Required(ErrorMessage = "El cultivo es obligatorio.")]
    public CropType? Crop { get; set; }

    [Required(ErrorMessage = "Elegí si el cultivo es de primera o de segunda.")]
    public CropSequence? Sequence { get; set; }

    [MaxLength(80, ErrorMessage = "La variedad no puede superar los 80 caracteres.")]
    public string? Variety { get; set; }

    [Range(0.01, 1_000_000, ErrorMessage = "La densidad tiene que ser mayor a cero.")]
    public decimal? SeedingRate { get; set; }

    public SeedingRateUnit? SeedingRateUnit { get; set; }

    /// <summary>Hectáreas a sembrar. Pueden superar las del lote (la pantalla solo avisa).</summary>
    [Range(0.01, 1_000_000, ErrorMessage = "Las hectáreas planificadas tienen que ser mayores a cero.")]
    public decimal? PlannedHectares { get; set; }

    public DateOnly? PlannedSowingDate { get; set; }
    public DateOnly? ExpectedHarvestDate { get; set; }

    /// <summary>Rinde esperado en kg/ha, para el presupuesto.</summary>
    [Range(0.01, 100_000, ErrorMessage = "El rinde esperado tiene que ser mayor a cero.")]
    public decimal? ExpectedYieldKgPerHa { get; set; }
}
