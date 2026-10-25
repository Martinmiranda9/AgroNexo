using AgroNexo.Application.Professionals.DTOs;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Professionals.UseCases;

/// <summary>
/// Perfil público del profesional. Lo ve cualquier usuario logueado, de cualquier tenant: por eso el DTO no lleva
/// contacto, documento ni ids internos, y de los campos en los que trabajó solo sale la cantidad.
/// </summary>
public class GetPublicProfessionalProfileUseCase : IGetPublicProfessionalProfileUseCase
{
    private readonly IProfessionalRepository _professionalRepository;
    private readonly IFarmMemberRepository _farmMemberRepository;

    public GetPublicProfessionalProfileUseCase(
        IProfessionalRepository professionalRepository,
        IFarmMemberRepository farmMemberRepository)
    {
        _professionalRepository = professionalRepository;
        _farmMemberRepository = farmMemberRepository;
    }

    public async Task<PublicProfessionalProfileResponse?> ExecuteAsync(
        long publicId,
        string viewerFirebaseUid,
        CancellationToken cancellationToken = default)
    {
        if (publicId <= 0)
            return null;

        var professional = await _professionalRepository.GetByPublicIdAcrossTenantsAsync(publicId, cancellationToken);
        if (professional == null)
            return null;

        var farmsWorked = await _farmMemberRepository.CountFarmsByProfessionalAsync(professional.Id, cancellationToken);
        var isOwner = professional.FirebaseUid == viewerFirebaseUid;

        return ProfessionalProfileMapper.ToPublicResponse(professional, farmsWorked, isOwner);
    }
}
