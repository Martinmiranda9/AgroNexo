namespace AgroNexo.Domain.Common;

/// <summary>
/// Reglas del CUIT/CUIL argentino: 11 dígitos (con o sin guiones) y dígito verificador módulo 11.
/// </summary>
public static class CuitRules
{
    public const int Length = 11;
    public const string ErrorMessage = "El CUIT no es válido. Revisá los 11 dígitos.";

    private static readonly int[] Weights = { 5, 4, 3, 2, 7, 6, 5, 4, 3, 2 };

    /// <summary>Saca guiones, puntos y espacios; devuelve los dígitos tal cual quedan.</summary>
    public static string Normalize(string? cuit) =>
        string.IsNullOrWhiteSpace(cuit)
            ? string.Empty
            : new string(cuit.Where(c => c is not ('-' or '.' or ' ')).ToArray());

    public static bool IsValid(string? cuit)
    {
        var digits = Normalize(cuit);
        if (digits.Length != Length || !digits.All(char.IsAsciiDigit))
            return false;

        var sum = 0;
        for (var i = 0; i < Weights.Length; i++)
            sum += (digits[i] - '0') * Weights[i];

        var check = 11 - (sum % 11);
        if (check == 11) check = 0;

        // Un resto que da 10 no tiene dígito posible: ese número no es un CUIT.
        return check != 10 && check == digits[10] - '0';
    }

    /// <summary>Formato de lectura: 20-12345678-6.</summary>
    public static string Format(string cuit)
    {
        var digits = Normalize(cuit);
        return digits.Length == Length ? $"{digits[..2]}-{digits[2..10]}-{digits[10]}" : cuit;
    }
}
