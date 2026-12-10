using System.Globalization;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Common;

/// <summary>
/// Un mes fiscal (año y mes) al que pertenecen los documentos de un CUIT. Se escribe <c>AAAA-MM</c> y se guarda como el
/// primer día del mes.
/// </summary>
public readonly record struct TaxMonth : IComparable<TaxMonth>
{
    public int Year { get; }
    public int Month { get; }

    public TaxMonth(int year, int month)
    {
        if (year is < 2000 or > 2100 || month is < 1 or > 12)
            throw new DomainValidationException(nameof(Month), "El mes no es válido.");
        Year = year;
        Month = month;
    }

    public static TaxMonth Of(DateOnly date) => new(date.Year, date.Month);

    /// <summary>De <c>AAAA-MM</c>; cualquier otra cosa es un error de validación.</summary>
    public static TaxMonth Parse(string? value)
    {
        if (value is { Length: 7 } && value[4] == '-'
            && int.TryParse(value.AsSpan(0, 4), NumberStyles.None, CultureInfo.InvariantCulture, out var year)
            && int.TryParse(value.AsSpan(5, 2), NumberStyles.None, CultureInfo.InvariantCulture, out var month))
            return new TaxMonth(year, month);

        throw new DomainValidationException("Month", "El mes va como AAAA-MM, por ejemplo 2026-11.");
    }

    public DateOnly FirstDay => new(Year, Month, 1);

    public TaxMonth Next() => Month == 12 ? new TaxMonth(Year + 1, 1) : new TaxMonth(Year, Month + 1);

    public int CompareTo(TaxMonth other) => (Year * 12 + Month).CompareTo(other.Year * 12 + other.Month);

    public static bool operator <(TaxMonth a, TaxMonth b) => a.CompareTo(b) < 0;
    public static bool operator >(TaxMonth a, TaxMonth b) => a.CompareTo(b) > 0;
    public static bool operator <=(TaxMonth a, TaxMonth b) => a.CompareTo(b) <= 0;
    public static bool operator >=(TaxMonth a, TaxMonth b) => a.CompareTo(b) >= 0;

    public override string ToString() => $"{Year:D4}-{Month:D2}";
}
