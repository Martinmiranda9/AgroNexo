using AgroNexo.Application.Professionals.DTOs;
using AgroNexo.Application.Professionals.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Public profile of a professional, readable by any authenticated user (producer or professional).
/// Shares the <c>api/v1/professionals</c> resource with <see cref="ProfessionalsController"/>, which manages the own profile.
/// </summary>
[Route("api/v1/professionals")]
public class ProfessionalPublicProfilesController : ApiControllerBase
{
    private readonly IGetPublicProfessionalProfileUseCase _getPublicProfessionalProfileUseCase;

    public ProfessionalPublicProfilesController(IGetPublicProfessionalProfileUseCase getPublicProfessionalProfileUseCase)
    {
        _getPublicProfessionalProfileUseCase = getPublicProfessionalProfileUseCase;
    }

    /// <summary>
    /// Retrieves the public profile of an active professional by public id. Contains no contact data, document,
    /// license number or internal ids; worked farms are returned only as a count.
    /// </summary>
    [HttpGet("{publicId:long}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(PublicProfessionalProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPublicProfile(long publicId, CancellationToken cancellationToken)
    {
        var profile = await _getPublicProfessionalProfileUseCase.ExecuteAsync(
            publicId, CurrentFirebaseUid ?? string.Empty, cancellationToken);
        if (profile == null)
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Perfil no encontrado",
                Detail = "No existe un profesional activo con ese identificador.",
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(profile);
    }
}
