namespace AgroNexo.Application.Common.Interfaces;

/// <summary>
/// Dónde quedan los archivos que sube la gente (por ahora, los documentos del mes). En desarrollo y en los tests es una
/// carpeta local; en producción, Firebase Storage. Las claves las arma el backend, nunca vienen de afuera.
/// </summary>
public interface IFileStorage
{
    Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken = default);

    /// <summary>El archivo para leerlo; <c>null</c> si no existe.</summary>
    Task<Stream?> OpenReadAsync(string key, CancellationToken cancellationToken = default);

    /// <summary>Borra el archivo; si no existe, no hace nada.</summary>
    Task DeleteAsync(string key, CancellationToken cancellationToken = default);
}
