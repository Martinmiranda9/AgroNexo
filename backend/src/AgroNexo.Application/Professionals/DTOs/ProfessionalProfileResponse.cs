using AgroNexo.Application.Common.DTOs;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Professionals.DTOs;

/// <summary>
/// Response DTO representing an agricultural professional's profile and service attributes.
/// </summary>
public class ProfessionalProfileResponse
{
    public Guid Id { get; set; }

    /// <summary>Human-readable numeric ID shown to the user (prefix varies by role: 12/14/16/19).</summary>
    public long PublicId { get; set; }

    public Guid TenantId { get; set; }
    public string FirebaseUid { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string DocumentNumber { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? LicenseNumber { get; set; }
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
    public int MaxCapacity { get; set; }
    public bool IsVerified { get; set; }
    public bool IsActive { get; set; }
    public List<CoordinateDto> CoverageAreaCoordinates { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}
