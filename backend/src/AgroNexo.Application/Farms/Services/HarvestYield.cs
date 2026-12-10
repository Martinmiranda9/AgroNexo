using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.Services;

/// <summary>Lo cosechado de un cultivo del plan y de dónde sale el dato.</summary>
public sealed record CropHarvest(
    HarvestSource Source,
    decimal? HarvestedHectares,
    decimal? TotalYieldKg,
    decimal? MoisturePercent,
    DateOnly? HarvestedOn,
    int OrderCount)
{
    public bool IsHarvested => TotalYieldKg.HasValue;

    public decimal? YieldKgPerHa => TotalYieldKg.HasValue && HarvestedHectares is > 0
        ? HarvestYield.KgPerHectare(TotalYieldKg.Value, HarvestedHectares.Value)
        : null;
}

/// <summary>
/// Rinde de cada cultivo del plan. Si el lote tiene la cosecha cargada a mano, manda esa; si no, se suman las órdenes de
/// cosecha finalizadas con producción de ese cultivo: sus kg, sus hectáreas ejecutadas (o, sin dato, las planificadas
/// del cultivo), la humedad promedio ponderada por kg y la última fecha.
/// </summary>
public static class HarvestYield
{
    public static IReadOnlyDictionary<Guid, CropHarvest> Compute(IEnumerable<LotCrop> crops, IEnumerable<FarmActivity> labors)
    {
        var ordersByCrop = labors
            .Where(a => a.Type == FarmActivityType.Harvest && a.Status == FarmActivityStatus.Completed && a.HasHarvestProduction)
            .GroupBy(a => a.HarvestLotCropId!.Value)
            .ToDictionary(g => g.Key, g => g.ToList());

        return crops.ToDictionary(c => c.Id, c =>
        {
            var orders = ordersByCrop.GetValueOrDefault(c.Id) ?? new List<FarmActivity>();
            if (c.HasHarvestRecord)
                return new CropHarvest(HarvestSource.Manual, c.HarvestedHectares, c.TotalYieldKg, c.MoisturePercent, c.HarvestedOn, orders.Count);

            return orders.Count == 0 ? None : FromOrders(c, orders);
        });
    }

    public static readonly CropHarvest None = new(HarvestSource.None, null, null, null, null, 0);

    /// <summary>
    /// Cultivo que cosecha una orden: el pedido (tiene que ser del lote en la campaña), el único o, con doble cultivo, el
    /// de cosecha esperada más cerca de la fecha (a igual distancia, o sin fechas, el de primera). <c>null</c> si el lote
    /// no tiene cultivo en la campaña o el pedido no es de ahí.
    /// </summary>
    public static LotCrop? HarvestedCrop(IEnumerable<LotCrop> cropsInCampaign, DateOnly date, Guid? lotCropId)
    {
        var crops = cropsInCampaign.OrderBy(c => c.Sequence).ToList();
        if (lotCropId.HasValue)
            return crops.FirstOrDefault(c => c.Id == lotCropId);

        return crops.MinBy(c => c.ExpectedHarvestDate.HasValue
            ? Math.Abs(c.ExpectedHarvestDate.Value.DayNumber - date.DayNumber)
            : int.MaxValue);
    }

    /// <summary>kg por hectárea, sin decimales.</summary>
    public static decimal KgPerHectare(decimal kg, decimal hectares) =>
        hectares > 0 ? Math.Round(kg / hectares, 0, MidpointRounding.AwayFromZero) : 0m;

    private static CropHarvest FromOrders(LotCrop crop, List<FarmActivity> orders)
    {
        var kg = orders.Sum(o => o.HarvestedKg!.Value);
        var hectares = orders.Sum(o => o.ExecutedHectares ?? crop.PlannedHectares);

        var withMoisture = orders.Where(o => o.HarvestMoisturePercent.HasValue).ToList();
        var moistureKg = withMoisture.Sum(o => o.HarvestedKg!.Value);
        decimal? moisture = moistureKg > 0
            ? Math.Round(withMoisture.Sum(o => o.HarvestMoisturePercent!.Value * o.HarvestedKg!.Value) / moistureKg, 1)
            : null;

        return new CropHarvest(
            HarvestSource.Orders,
            hectares,
            kg,
            moisture,
            orders.Max(o => o.ExecutedOn ?? o.Date),
            orders.Count);
    }
}
