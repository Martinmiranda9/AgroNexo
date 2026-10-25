using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Professionals.DTOs;
using AgroNexo.Domain.Entities;

namespace AgroNexo.Application.Professionals.UseCases;

/// <summary>
/// Mapeo del profesional a sus DTOs: el perfil propio (completo) y el perfil público (sin datos privados).
/// </summary>
public static class ProfessionalProfileMapper
{
    public static ProfessionalProfileResponse ToResponse(Professional professional) => new()
    {
        Id = professional.Id,
        PublicId = professional.PublicId,
        TenantId = professional.TenantId,
        FirebaseUid = professional.FirebaseUid,
        FirstName = professional.FirstName,
        LastName = professional.LastName,
        DocumentNumber = professional.DocumentNumber,
        PhoneNumber = professional.PhoneNumber,
        Email = professional.Email,
        LicenseNumber = professional.LicenseNumber,
        Role = professional.Role,
        Specialty = professional.Specialty,
        Bio = professional.Bio,
        Services = professional.Services.ToList(),
        Crops = professional.Crops.ToList(),
        CoverageScope = professional.CoverageScope,
        CoveredProvinces = professional.CoveredProvinces.ToList(),
        Country = professional.Country,
        Province = professional.Province,
        City = professional.City,
        YearsExperience = professional.YearsExperience,
        MaxCapacity = professional.MaxCapacity,
        IsVerified = professional.IsVerified,
        IsActive = professional.IsActive,
        CoverageAreaCoordinates = GeometryHelper.ToCoordinateDtos(professional.CoverageArea),
        CreatedAt = professional.CreatedAt,
        UpdatedAt = professional.UpdatedAt
    };

    public static PublicProfessionalProfileResponse ToPublicResponse(
        Professional professional,
        int farmsWorkedCount,
        bool isOwner) => new()
    {
        PublicId = professional.PublicId,
        FirstName = professional.FirstName,
        LastName = professional.LastName,
        Role = professional.Role,
        Specialty = professional.Specialty,
        Bio = professional.Bio,
        Services = professional.Services.ToList(),
        Crops = professional.Crops.ToList(),
        CoverageScope = professional.CoverageScope,
        CoveredProvinces = professional.CoveredProvinces.ToList(),
        Country = professional.Country,
        Province = professional.Province,
        City = professional.City,
        YearsExperience = professional.YearsExperience,
        IsVerified = professional.IsVerified,
        MemberSince = professional.CreatedAt,
        FarmsWorkedCount = farmsWorkedCount,
        CoverageAreaCoordinates = GeometryHelper.ToCoordinateDtos(professional.CoverageArea),
        IsOwner = isOwner
    };
}
