using System.Security.Cryptography;
using System.Text;
using AgroNexo.Domain.Common;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Link de solo lectura de una orden para el contratista, que no tiene cuenta: con él ve la orden y marca el avance. Se
/// guarda solo el hash del token (el token se muestra una vez, al crearlo). Deja de servir a los 30 días, cuando la orden
/// se finaliza o cuando se genera uno nuevo para la misma orden.
/// </summary>
public class WorkOrderShareToken : BaseEntity, IAggregateRoot
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromDays(30);
    private const int TokenBytes = 32;

    public Guid FarmId { get; private set; }
    public Guid ActivityId { get; private set; }
    public string TokenHash { get; private set; } = string.Empty;
    public DateTime ExpiresAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }

    /// <summary>Profesional que lo generó; <c>null</c> si fue el productor dueño.</summary>
    public Guid? CreatedByProfessionalId { get; private set; }

    // Parameterless constructor for EF Core
    protected WorkOrderShareToken()
    {
    }

    private WorkOrderShareToken(Guid farmId, Guid activityId, string tokenHash, DateTime nowUtc, Guid? createdByProfessionalId)
    {
        Id = Guid.NewGuid();
        FarmId = farmId;
        ActivityId = activityId;
        TokenHash = tokenHash;
        CreatedAt = nowUtc;
        ExpiresAt = nowUtc.Add(Lifetime);
        CreatedByProfessionalId = createdByProfessionalId;
    }

    /// <summary>Genera un link nuevo y devuelve el token en claro, que después no se puede volver a leer.</summary>
    public static (WorkOrderShareToken Link, string Token) Issue(FarmActivity order, DateTime nowUtc, Guid? createdByProfessionalId)
    {
        if (order.IsTask)
            throw new DomainException("Las tareas del equipo no se mandan por link.");

        if (!order.IsOpen)
            throw new DomainException("La orden ya está finalizada: no hace falta mandarla.");

        var token = Base64Url(RandomNumberGenerator.GetBytes(TokenBytes));
        return (new WorkOrderShareToken(order.FarmId, order.Id, Hash(token), nowUtc, createdByProfessionalId), token);
    }

    public bool IsUsableAt(DateTime nowUtc) => RevokedAt == null && nowUtc < ExpiresAt;

    public void Revoke(DateTime nowUtc)
    {
        RevokedAt ??= nowUtc;
        MarkUpdated();
    }

    public static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token ?? string.Empty))).ToLowerInvariant();

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
