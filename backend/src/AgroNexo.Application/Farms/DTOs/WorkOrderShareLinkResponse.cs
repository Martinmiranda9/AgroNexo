namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Link nuevo de una orden para el contratista. El token se muestra solo esta vez; el front arma la URL pública y el
/// mensaje de WhatsApp.
/// </summary>
public class WorkOrderShareLinkResponse
{
    public string Token { get; set; } = string.Empty;

    /// <summary>Ruta pública del front (<c>/o/{token}</c>).</summary>
    public string Path { get; set; } = string.Empty;

    public DateTime ExpiresAt { get; set; }
}
