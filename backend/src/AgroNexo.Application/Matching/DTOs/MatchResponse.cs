using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Matching.DTOs;

/// <summary>
/// Response DTO representing a cross-tenant Match relationship.
/// </summary>
public class MatchResponse
{
    public Guid Id { get; set; }
    public Guid ProducerId { get; set; }
    public string ProducerName { get; set; } = string.Empty;
    public Guid ProfessionalId { get; set; }

    /// <summary>Id público del profesional: arma el link a su perfil. 0 si el profesional ya no está activo.</summary>
    public long ProfessionalPublicId { get; set; }
    public string ProfessionalName { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;
    public MatchStatus Status { get; set; }
    public DateTime RequestedAt { get; set; }
    public DateTime? RespondedAt { get; set; }

    /// <summary>Contexto del pedido que adjuntó el productor; null si se creó sin ficha.</summary>
    public NeedBriefResponse? NeedBrief { get; set; }

    /// <summary>
    /// Contacto del productor. Solo se completa para el profesional invitado cuando el Match está activo;
    /// en cualquier otro caso es null.
    /// </summary>
    public MatchContactResponse? ProducerContact { get; set; }

    /// <summary>
    /// Contacto del profesional. Solo se completa para el productor que envió el pedido cuando el Match está activo;
    /// en cualquier otro caso es null.
    /// </summary>
    public MatchContactResponse? ProfessionalContact { get; set; }
}
