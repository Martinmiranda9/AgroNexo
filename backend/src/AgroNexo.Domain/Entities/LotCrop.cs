using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Cultivo de un lote en una campaña, con su plan: variedad, densidad, hectáreas y fecha de siembra planificadas. Un lote
/// tiene como mucho uno de primera y uno de segunda por campaña (por ejemplo trigo y soja de segunda). Las hectáreas
/// planificadas arrancan con las del lote y pueden superarlas (solo se avisa). Se crea desde <see cref="Lot"/>.
/// </summary>
public class LotCrop : BaseEntity
{
    public const int VarietyMaxLength = 80;
    public const decimal SeedingRateMax = 1_000_000m;
    public const decimal PlannedHectaresMax = 1_000_000m;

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

        Crop = plan.Crop;
        Sequence = plan.Sequence;
        Variety = NormalizeVariety(plan.Variety);
        (SeedingRate, SeedingRateUnit) = NormalizeSeedingRate(plan.SeedingRate, plan.SeedingRateUnit);
        PlannedHectares = plannedHectares;
        PlannedSowingDate = plan.PlannedSowingDate;
        ExpectedHarvestDate = plan.ExpectedHarvestDate;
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
