using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Common;

/// <summary>Un formato de archivo aceptado para los documentos del mes.</summary>
public sealed record TaxDocumentFileFormat(string ContentType, string Extension);

/// <summary>
/// Qué archivos se aceptan como documento del mes: PDF, JPG o PNG de hasta 10 MB. El formato sale de los primeros bytes
/// del archivo, no del nombre ni del tipo que manda el navegador.
/// </summary>
public static class TaxDocumentFileRules
{
    public const long MaxBytes = 10 * 1024 * 1024;
    public const int FileNameMaxLength = 150;

    /// <summary>Cuántos bytes del principio hacen falta para reconocer el formato.</summary>
    public const int HeaderLength = 8;

    public static readonly TaxDocumentFileFormat Pdf = new("application/pdf", ".pdf");
    public static readonly TaxDocumentFileFormat Jpeg = new("image/jpeg", ".jpg");
    public static readonly TaxDocumentFileFormat Png = new("image/png", ".png");

    private static readonly byte[] PdfMagic = "%PDF-"u8.ToArray();
    private static readonly byte[] JpegMagic = { 0xFF, 0xD8, 0xFF };
    private static readonly byte[] PngMagic = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };

    /// <summary>El formato según los primeros bytes; <c>null</c> si no es PDF, JPG ni PNG.</summary>
    public static TaxDocumentFileFormat? Detect(ReadOnlySpan<byte> header)
    {
        if (header.StartsWith(PdfMagic)) return Pdf;
        if (header.StartsWith(PngMagic)) return Png;
        if (header.StartsWith(JpegMagic)) return Jpeg;
        return null;
    }

    /// <summary>Revisa tamaño y formato; devuelve el formato reconocido.</summary>
    public static TaxDocumentFileFormat Validate(long sizeBytes, ReadOnlySpan<byte> header)
    {
        if (sizeBytes <= 0)
            throw new DomainValidationException("File", "El archivo está vacío.");
        if (sizeBytes > MaxBytes)
            throw new DomainValidationException("File", "El archivo no puede pasar de 10 MB.");

        return Detect(header)
            ?? throw new DomainValidationException("File", "Solo se aceptan archivos PDF, JPG o PNG.");
    }

    /// <summary>
    /// El nombre para mostrar y para la descarga: sin carpetas ni caracteres de control, recortado y con la extensión
    /// del formato reconocido.
    /// </summary>
    public static string CleanFileName(string? fileName, TaxDocumentFileFormat format)
    {
        var name = Path.GetFileName((fileName ?? string.Empty).Replace('\\', '/'));
        name = new string(name.Where(c => !char.IsControl(c) && c != '"').ToArray()).Trim();
        var stem = Path.GetFileNameWithoutExtension(name);
        if (string.IsNullOrWhiteSpace(stem)) stem = "documento";

        var maxStem = FileNameMaxLength - format.Extension.Length;
        if (stem.Length > maxStem) stem = stem[..maxStem];
        return stem + format.Extension;
    }
}
