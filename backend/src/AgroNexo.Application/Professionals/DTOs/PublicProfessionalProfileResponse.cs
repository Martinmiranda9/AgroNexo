using AgroNexo.Application.Common.DTOs;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Professionals.DTOs;

/// <summary>
/// Perfil público del profesional, visible para cualquier usuario logueado. Sin datos de contacto, documento,
/// número de matrícula ni identificadores internos: el contacto llega recién con un match aceptado.
/// </summary>
public class PublicProfessionalProfileResponse
{
    public long PublicId { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public ProfessionalRole Role { get; set; }
    public string Specialty { get; set; } = string.Empty;
    public string? Bio { get; set; }
    public List<string> Services { get; set; } = new();
    public List<CropType> Crops { get; set; } = new();
    public CoverageScope CoverageScope { get; set; }
    public List<string> CoveredProvinces { get; set; } = new();
    public string? Country { get; set; }
    public string? Province { get; set; }
    public string? City { get; set; }
    public int YearsExperience { get; set; }

    /// <summary>Matrícula verificada por AgroNexo.</summary>
    public bool IsVerified { get; set; }

    /// <summary>Fecha de alta en AgroNexo ("en AgroNexo desde").</summary>
    public DateTime MemberSince { get; set; }

    /// <summary>Campos distintos en los que trabajó, incluidos los que ya dejó. Solo la cantidad.</summary>
    public int FarmsWorkedCount { get; set; }

    public List<CoordinateDto> CoverageAreaCoordinates { get; set; } = new();

    /// <summary>Quien mira es el mismo profesional: puede editar su perfil.</summary>
    public bool IsOwner { get; set; }
}
