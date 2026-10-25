using AgroNexo.Application.Common.Helpers;
using AgroNexo.Application.Identity.UseCases;
using AgroNexo.Application.Professionals.DTOs;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Professionals.UseCases;

/// <summary>
/// Updates an authenticated professional's profile, coverage polygon, specialty, and workload capacity.
/// </summary>
public class UpdateProfessionalProfileUseCase : IUpdateProfessionalProfileUseCase
{
    private readonly IProfessionalRepository _professionalRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateProfessionalProfileUseCase(
        IProfessionalRepository professionalRepository,
        IUnitOfWork unitOfWork)
    {
        _professionalRepository = professionalRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<ProfessionalProfileResponse> ExecuteAsync(
        string firebaseUid,
        UpdateProfessionalProfileRequest request,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(firebaseUid))
            throw new DomainValidationException(nameof(firebaseUid), "El identificador de usuario es obligatorio.");

        if (request == null)
            throw new ArgumentNullException(nameof(request));

        var professional = await _professionalRepository.GetByFirebaseUidAsync(firebaseUid, cancellationToken);
        if (professional == null)
            throw new EntityNotFoundException("Profesional", firebaseUid);

        RegisterUserUseCase.EnsurePhoneNumber(request.PhoneNumber);
        RegisterUserUseCase.EnsureLicenseNumber(request.Role, request.LicenseNumber);

        var coveragePolygon = request.CoverageAreaCoordinates != null
            ? GeometryHelper.CreatePolygon(request.CoverageAreaCoordinates)
            : professional.CoverageArea;

        professional.UpdateProfile(
            request.FirstName,
            request.LastName,
            request.DocumentNumber ?? string.Empty,
            request.Role,
            request.Specialty ?? string.Empty,
            request.YearsExperience,
            request.MaxCapacity,
            coveragePolygon,
            request.PhoneNumber,
            request.LicenseNumber,
            // El request no trae el correo: se conserva el que ya tiene en vez de borrarlo.
            professional.Email);

        if (request.Province != null)
        {
            RegisterUserUseCase.EnsurePlace(request.Province, request.City);
            professional.UpdateLocation(request.Country, request.Province, request.City);
        }

        if (request.CoverageScope is { } scope)
        {
            RegisterUserUseCase.EnsureCoverageScope(request.Role, scope);
            professional.UpdateCoverageScope(scope, request.CoveredProvinces);
        }

        professional.UpdatePublicProfile(request.Bio, request.Services, request.Crops);

        await _professionalRepository.UpdateAsync(professional, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return ProfessionalProfileMapper.ToResponse(professional);
    }
}
