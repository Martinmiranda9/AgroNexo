using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Cultivo de un lote en una campaña, con su plan: variedad, densidad, hectáreas y fecha de siembra planificadas. Un lote
/// tiene como mucho uno de primera y uno de segunda por campaña (por ejemplo trigo y soja de segunda). Las hectáreas
/// planificadas arrancan con las del lote y pueden superarlas (solo se avisa). Se crea desde <see cref="Lot"/>.
/// La cosecha cargada a mano (hectáreas, kg, humedad y fecha) es el dato del lote: si está, manda sobre lo que suman las
/// órdenes de cosecha finalizadas.
/// </summary>
public class LotCrop : BaseEntity
{
    public const int VarietyMaxLength = 80;
    public const decimal SeedingRateMax = 1_000_000m;
    public const decimal PlannedHectaresMax = 1_000_000m;
    public const decimal ExpectedYieldMax = 100_000m;
    public const decimal TotalYieldMax = 1_000_000_000m;
    public const decimal MoistureMax = 100m;

    public Guid LotId { get; private set; }
    public Guid CampaignId { get; private set; }
    public CropType Crop { get; private set; }
    public CropSequence Sequence { get; private set; }

    /// <summary>Variedad o híbrido, en texto libre (por ejemplo "DM 46i20").</summary>
    public string? Variety { get; private set; }

    public decimal? SeedingRate { get; private set; }
    public SeedingRateUnit? SeedingRateUnit { get; private set; }
    public decimal PlannedHectares { get; private set; }
    public DateOnly? PlannedSowingDate { get; private set; }
    public DateOnly? SowingDate { get; private set; }
    public DateOnly? ExpectedHarvestDate { get; private set; }

    /// <summary>Rinde esperado en kg/ha, para el presupuesto y el margen estimado.</summary>
    public decimal? ExpectedYieldKgPerHa { get; private set; }

    /// <summary>Cosecha cargada a mano: van las cuatro juntas o ninguna (la humedad es opcional).</summary>
    public decimal? HarvestedHectares { get; private set; }
    public decimal? TotalYieldKg { get; private set; }
    public decimal? MoisturePercent { get; private set; }
    public DateOnly? HarvestedOn { get; private set; }

    public bool HasHarvestRecord => TotalYieldKg.HasValue;

    // Parameterless constructor for EF Core
    protected LotCrop()
    {
    }

    internal LotCrop(Guid lotId, Guid campaignId, CropPlan plan, decimal lotHectares, DateOnly? sowingDate = null)
    {
        if (campaignId == Guid.Empty)
            throw new DomainValidationException(nameof(CampaignId), "La campaña es obligatoria.");

        if (sowingDate.HasValue && plan.ExpectedHarvestDate.HasValue && plan.ExpectedHarvestDate <= sowingDate)
            throw new DomainValidationException(nameof(ExpectedHarvestDate), "La cosecha tiene que ser posterior a la siembra.");

        Id = Guid.NewGuid();
        LotId = lotId;
        CampaignId = campaignId;
        SowingDate = sowingDate;
        ApplyPlan(plan, lotHectares);
        CreatedAt = DateTime.UtcNow;
    }

    /// <summary>Reemplaza el plan del cultivo; sin hectáreas, se toman las del lote.</summary>
    internal void UpdatePlan(CropPlan plan, decimal lotHectares)
    {
        ApplyPlan(plan, lotHectares);
        MarkUpdated();
    }

    /// <summary>Carga o corrige la cosecha del lote; reemplaza lo que hubiera.</summary>
    internal void RecordHarvest(HarvestRecord harvest)
    {
        ArgumentNullException.ThrowIfNull(harvest);
        ValidateHarvest(harvest);

        if (SowingDate.HasValue && harvest.HarvestedOn < SowingDate)
            throw new DomainValidationException(nameof(HarvestedOn), "La cosecha no puede ser anterior a la siembra.");

        HarvestedHectares = harvest.Hectares;
        TotalYieldKg = harvest.TotalYieldKg;
        MoisturePercent = harvest.MoisturePercent;
        HarvestedOn = harvest.HarvestedOn;
        MarkUpdated();
    }

    /// <summary>Borra la cosecha cargada a mano; vuelve a contar lo de las órdenes de cosecha.</summary>
    internal void ClearHarvest()
    {
        HarvestedHectares = null;
        TotalYieldKg = null;
        MoisturePercent = null;
        HarvestedOn = null;
        MarkUpdated();
    }

    /// <summary>Hectáreas, kg y humedad de una cosecha; lo comparten la carga a mano y las órdenes.</summary>
    public static void ValidateHarvest(HarvestRecord harvest)
    {
        ArgumentNullException.ThrowIfNull(harvest);

        if (harvest.Hectares <= 0 || harvest.Hectares > PlannedHectaresMax)
            throw new DomainValidationException(nameof(HarvestedHectares), "Las hectáreas cosechadas tienen que ser mayores a cero.");

        ValidateProduction(harvest.TotalYieldKg, harvest.MoisturePercent);
    }

    /// <summary>La producción va en kg y es mayor a cero; la humedad, si viene, va de 0 a 100 %.</summary>
    public static void ValidateProduction(decimal totalYieldKg, decimal? moisturePercent)
    {
        if (totalYieldKg <= 0 || totalYieldKg > TotalYieldMax)
            throw new DomainValidationException(nameof(TotalYieldKg), "La producción tiene que ser mayor a cero.");

        if (moisturePercent is < 0 or > MoistureMax)
            throw new DomainValidationException(nameof(MoisturePercent), "La humedad va de 0 a 100 %.");
    }

    private void ApplyPlan(CropPlan plan, decimal lotHectares)
    {
        ArgumentNullException.ThrowIfNull(plan);

        if (!Enum.IsDefined(plan.Crop))
            throw new DomainValidationException(nameof(Crop), "El cultivo no es válido.");

        if (!Enum.IsDefined(plan.Sequence))
            throw new DomainValidationException(nameof(Sequence), "Elegí si el cultivo es de primera o de segunda.");

        var plannedHectares = plan.PlannedHectares ?? lotHectares;
        if (plannedHectares <= 0 || plannedHectares > PlannedHectaresMax)
            throw new DomainValidationException(nameof(PlannedHectares), "Las hectáreas planificadas tienen que ser mayores a cero.");

        if (plan.PlannedSowingDate.HasValue && plan.ExpectedHarvestDate.HasValue && plan.ExpectedHarvestDate <= plan.PlannedSowingDate)
            throw new DomainValidationException(nameof(ExpectedHarvestDate), "La cosecha tiene que ser posterior a la siembra planificada.");

        if (plan.ExpectedYieldKgPerHa is <= 0 or > ExpectedYieldMax)
            throw new DomainValidationException(nameof(ExpectedYieldKgPerHa), "El rinde esperado tiene que ser mayor a cero.");

        Crop = plan.Crop;
        Sequence = plan.Sequence;
        Variety = NormalizeVariety(plan.Variety);
        (SeedingRate, SeedingRateUnit) = NormalizeSeedingRate(plan.SeedingRate, plan.SeedingRateUnit);
        PlannedHectares = plannedHectares;
        PlannedSowingDate = plan.PlannedSowingDate;
        ExpectedHarvestDate = plan.ExpectedHarvestDate;
        ExpectedYieldKgPerHa = plan.ExpectedYieldKgPerHa;
    }

    private static string? NormalizeVariety(string? variety)
    {
        if (string.IsNullOrWhiteSpace(variety))
            return null;

        var trimmed = variety.Trim();
        if (trimmed.Length > VarietyMaxLength)
            throw new DomainValidationException(nameof(Variety), $"La variedad no puede superar los {VarietyMaxLength} caracteres.");

        return trimmed;
    }

    /// <summary>La densidad va siempre con su unidad; sin densidad, la unidad no se guarda.</summary>
    private static (decimal?, SeedingRateUnit?) NormalizeSeedingRate(decimal? rate, SeedingRateUnit? unit)
    {
        if (rate == null)
            return (null, null);

        if (rate <= 0 || rate > SeedingRateMax)
            throw new DomainValidationException(nameof(SeedingRate), "La densidad tiene que ser mayor a cero.");

        if (unit == null || !Enum.IsDefined(unit.Value))
            throw new DomainValidationException(nameof(SeedingRateUnit), "Elegí la unidad de la densidad.");

        return (rate, unit);
    }
}
