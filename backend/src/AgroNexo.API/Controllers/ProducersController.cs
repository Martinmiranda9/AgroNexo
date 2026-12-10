using AgroNexo.Application.Producers.DTOs;
using AgroNexo.Application.Producers.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Manages agricultural producer profile information.
/// </summary>
[Route("api/v1/producers")]
public class ProducersController : ApiControllerBase
{
    private readonly IGetProducerProfileUseCase _getProducerProfileUseCase;
    private readonly IUpdateProducerProfileUseCase _updateProducerProfileUseCase;

    public ProducersController(
        IGetProducerProfileUseCase getProducerProfileUseCase,
        IUpdateProducerProfileUseCase updateProducerProfileUseCase)
    {
        _getProducerProfileUseCase = getProducerProfileUseCase;
        _updateProducerProfileUseCase = updateProducerProfileUseCase;
    }

    /// <summary>
    /// Retrieves the profile details of the currently authenticated producer.
    /// </summary>
    [HttpGet("me")]
    [Authorize(Policy = "IsProducer")]
    [ProducesResponseType(typeof(ProducerProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMyProfile(CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "No autorizado",
                Detail = "No se pudo obtener el identificador de usuario del token.",
                Instance = HttpContext.Request.Path
            });
        }

        var profile = await _getProducerProfileUseCase.GetByFirebaseUidAsync(firebaseUid, cancellationToken);
        if (profile == null)
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Perfil no encontrado",
                Detail = "No se encontró el perfil de productor correspondiente al usuario autenticado.",
                Instance = HttpContext.Request.Path
            });
        }

        return Ok(profile);
    }

    /// <summary>
    /// Completa o corrige el perfil del productor autenticado: los datos que el registro ya no pide
    /// (WhatsApp, documento, superficie, qué profesionales busca) y que se piden cuando hacen falta.
    /// </summary>
    [HttpPut("me")]
    [Authorize(Policy = "IsProducer")]
    [ProducesResponseType(typeof(ProducerProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateMyProfile(
        [FromBody] UpdateProducerProfileRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "No autorizado",
                Detail = "No se pudo obtener el identificador de usuario del token.",
                Instance = HttpContext.Request.Path
            });
        }

        var updatedProfile = await _updateProducerProfileUseCase.ExecuteAsync(firebaseUid, request, cancellationToken);
        return Ok(updatedProfile);
    }
}
