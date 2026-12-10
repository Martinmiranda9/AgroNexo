using System.Net;
using AgroNexo.Application.Common.Interfaces;
using Google;
using Google.Cloud.Storage.V1;

namespace AgroNexo.Infrastructure.Storage;

/// <summary>
/// Archivos en el bucket de Firebase Storage (Google Cloud Storage), privados: solo el backend los lee y los entrega a
/// quien tiene permiso. La credencial es la cuenta de servicio de <c>GOOGLE_APPLICATION_CREDENTIALS</c> o la del
/// archivo configurado.
/// </summary>
public class FirebaseFileStorage : IFileStorage
{
    private readonly StorageClient _client;
    private readonly string _bucket;

    public FirebaseFileStorage(StorageClient client, string bucket)
    {
        _client = client;
        _bucket = bucket;
    }

    public async Task SaveAsync(string key, Stream content, string contentType, CancellationToken cancellationToken = default)
    {
        await _client.UploadObjectAsync(_bucket, key, contentType, content, cancellationToken: cancellationToken);
    }

    public async Task<Stream?> OpenReadAsync(string key, CancellationToken cancellationToken = default)
    {
        var buffer = new MemoryStream();
        try
        {
            await _client.DownloadObjectAsync(_bucket, key, buffer, cancellationToken: cancellationToken);
        }
        catch (GoogleApiException e) when (e.HttpStatusCode == HttpStatusCode.NotFound)
        {
            await buffer.DisposeAsync();
            return null;
        }

        buffer.Position = 0;
        return buffer;
    }

    public async Task DeleteAsync(string key, CancellationToken cancellationToken = default)
    {
        try
        {
            await _client.DeleteObjectAsync(_bucket, key, cancellationToken: cancellationToken);
        }
        catch (GoogleApiException e) when (e.HttpStatusCode == HttpStatusCode.NotFound)
        {
        }
    }
}
