using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Domain.Common;

/// <summary>El semáforo de un CUIT y sus motivos, ordenados del más grave al más leve.</summary>
public sealed record TaxStatusEvaluation(TaxTrafficLight Light, IReadOnlyList<TaxAlertReason> Reasons);

/// <summary>
/// Semáforo fiscal (M14.2). Rojo: SISA en Estado 3, inactivo o no inscripto, RENSPA vencido o nunca consultado.
/// Naranja: SISA en Estado 2, RENSPA sin actualizar, domicilio electrónico sin revisar o la última consulta con más de
/// 30 días. Verde: el resto.
/// </summary>
public static class TaxStatusEvaluator
{
    public const int StaleAfterDays = 30;

    private static readonly IReadOnlyDictionary<TaxAlertReason, TaxTrafficLight> LightOf =
        new Dictionary<TaxAlertReason, TaxTrafficLight>
        {
            [TaxAlertReason.NeverChecked] = TaxTrafficLight.Red,
            [TaxAlertReason.SisaState3] = TaxTrafficLight.Red,
            [TaxAlertReason.SisaInactive] = TaxTrafficLight.Red,
            [TaxAlertReason.SisaNotRegistered] = TaxTrafficLight.Red,
            [TaxAlertReason.RenspaExpired] = TaxTrafficLight.Red,
            [TaxAlertReason.SisaState2] = TaxTrafficLight.Orange,
            [TaxAlertReason.RenspaOutdated] = TaxTrafficLight.Orange,
            [TaxAlertReason.ElectronicAddressNotChecked] = TaxTrafficLight.Orange,
            [TaxAlertReason.StaleCheck] = TaxTrafficLight.Orange
        };

    /// <summary>Evalúa la consulta vigente (la más reciente); sin consultas, rojo por "nunca consultado".</summary>
    public static TaxStatusEvaluation Evaluate(TaxStatusRecord? latest, DateOnly today)
    {
        if (latest == null)
            return new TaxStatusEvaluation(TaxTrafficLight.Red, new[] { TaxAlertReason.NeverChecked });

        var reasons = new List<TaxAlertReason>();

        switch (latest.SisaStatus)
        {
            case SisaStatus.State2: reasons.Add(TaxAlertReason.SisaState2); break;
            case SisaStatus.State3: reasons.Add(TaxAlertReason.SisaState3); break;
            case SisaStatus.Inactive: reasons.Add(TaxAlertReason.SisaInactive); break;
            case SisaStatus.NotRegistered: reasons.Add(TaxAlertReason.SisaNotRegistered); break;
        }

        if (latest.RenspaStatus == RenspaStatus.Expired) reasons.Add(TaxAlertReason.RenspaExpired);
        if (latest.RenspaStatus == RenspaStatus.Outdated) reasons.Add(TaxAlertReason.RenspaOutdated);
        if (!latest.ElectronicAddressChecked) reasons.Add(TaxAlertReason.ElectronicAddressNotChecked);
        if (today.DayNumber - latest.CheckedOn.DayNumber > StaleAfterDays) reasons.Add(TaxAlertReason.StaleCheck);

        var ordered = reasons.OrderByDescending(r => LightOf[r]).ToList();
        var light = ordered.Count == 0 ? TaxTrafficLight.Green : LightOf[ordered[0]];
        return new TaxStatusEvaluation(light, ordered);
    }
}
