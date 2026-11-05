namespace AgroNexo.Application.Farms.UseCases;

/// <summary>Archivo generado para descargar.</summary>
public sealed record FileDownload(byte[] Content, string ContentType, string FileName);

public interface IExportWorkOrderPdfUseCase
{
    /// <summary>PDF de una orden o tarea, para quien la puede ver.</summary>
    Task<FileDownload> ExportAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default);
}
