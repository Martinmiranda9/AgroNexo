using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.Services;

/// <summary>Lo sembrado de un cultivo del plan.</summary>
public sealed record SownCrop(decimal SownHectares, DateOnly? ActualSowingDate, bool IsSown)
{
    public static readonly SownCrop None = new(0m, null, false);
}

/// <summary>
/// Cuánto se sembró de cada cultivo del plan, a partir de las actividades de Siembra del lote en la campaña. Cuentan las
/// en proceso y las finalizadas, con la regla del avance de labores del tablero: una finalizada suma sus hectáreas (o
/// todo lo planificado si no las cargaron) y una en proceso, las que lleva si las cargaron; nunca más que lo
/// planificado. La fecha real es la de la primera. Con doble cultivo, cada siembra va al cultivo cuya fecha planificada
/// está más cerca (a igual distancia, o sin fechas, al de primera).
/// </summary>
public static class SowingProgress
{
    public static IReadOnlyDictionary<Guid, SownCrop> Compute(IEnumerable<LotCrop> crops, IEnumerable<FarmActivity> labors)
    {
        var cropsByLot = crops.GroupBy(c => c.LotId).ToDictionary(g => g.Key, g => g.OrderBy(c => c.Sequence).ToList());
        var sowings = labors
            .Where(a => a.Type == FarmActivityType.Sowing && a.LotId.HasValue
                && a.Status is FarmActivityStatus.InProgress or FarmActivityStatus.Completed)
            .ToList();

        var assigned = new Dictionary<Guid, List<FarmActivity>>();
        foreach (var sowing in sowings)
        {
            if (!cropsByLot.TryGetValue(sowing.LotId!.Value, out var lotCrops))
                continue;

            var target = lotCrops.MinBy(c => DistanceInDays(c, sowing.Date))!;
            if (!assigned.TryGetValue(target.Id, out var list))
                assigned[target.Id] = list = new List<FarmActivity>();
            list.Add(sowing);
        }

        return cropsByLot.Values
            .SelectMany(c => c)
            .ToDictionary(c => c.Id, c => assigned.TryGetValue(c.Id, out var list) ? Sown(c, list) : SownCrop.None);
    }

    /// <summary>Sembrado sobre planificado, entre 0 y 1.</summary>
    public static decimal Ratio(decimal sown, decimal planned) =>
        planned > 0 ? Math.Round(Math.Min(sown, planned) / planned, 4) : 0m;

    private static SownCrop Sown(LotCrop crop, List<FarmActivity> sowings)
    {
        var hectares = sowings.Sum(a => a.Status == FarmActivityStatus.Completed
            ? a.HectaresWorked ?? crop.PlannedHectares
            : a.HectaresWorked ?? 0m);

        return new SownCrop(Math.Min(hectares, crop.PlannedHectares), sowings.Min(a => a.Date), true);
    }

    private static int DistanceInDays(LotCrop crop, DateOnly date) =>
        crop.PlannedSowingDate.HasValue ? Math.Abs(crop.PlannedSowingDate.Value.DayNumber - date.DayNumber) : int.MaxValue;
}
