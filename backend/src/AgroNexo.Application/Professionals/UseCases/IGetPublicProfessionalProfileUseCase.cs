using AgroNexo.Application.Professionals.DTOs;

namespace AgroNexo.Application.Professionals.UseCases;

public interface IGetPublicProfessionalProfileUseCase
{
    /// <summary>
    /// Perfil público por <c>PublicId</c>, visto por el usuario <paramref name="viewerFirebaseUid"/>.
    /// Null si no existe o el profesional está inactivo.
    /// </summary>
    Task<PublicProfessionalProfileResponse?> ExecuteAsync(long publicId, string viewerFirebaseUid, CancellationToken cancellationToken = default);
}
