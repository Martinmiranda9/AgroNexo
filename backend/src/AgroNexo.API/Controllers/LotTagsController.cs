using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Free tags for the lots of a farm ("Alquilado", "Ambiente bajo"). The whole team reads them; only the owner producer
/// creates, renames and deletes them (assigning them to lots is <c>PUT lots/{lotId}/tags</c>). A farm the caller cannot
/// access answers 404; a team member trying to manage tags answers 403.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/lot-tags")]
public class LotTagsController : ApiControllerBase
{
    private readonly IManageLotTagsUseCase _manageLotTagsUseCase;

    public LotTagsController(IManageLotTagsUseCase manageLotTagsUseCase)
    {
        _manageLotTagsUseCase = manageLotTagsUseCase;
    }

    /// <summary>Tags of the farm, by name.</summary>
    [HttpGet]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<LotTagResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTags([FromRoute] Guid farmId, CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageLotTagsUseCase.ListAsync(farmId, firebaseUid, cancellationToken));
    }

    /// <summary>Creates a tag. Returns 409 if the farm already has a tag with that name.</summary>
    [HttpPost]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(LotTagResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateTag(
        [FromRoute] Guid farmId,
        [FromBody] LotTagRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var tag = await _manageLotTagsUseCase.CreateAsync(farmId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetTags), new { farmId }, tag);
    }

    /// <summary>Renames a tag. Returns 409 if the farm already has a tag with that name.</summary>
    [HttpPut("{tagId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(LotTagResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> RenameTag(
        [FromRoute] Guid farmId,
        [FromRoute] Guid tagId,
        [FromBody] LotTagRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageLotTagsUseCase.RenameAsync(farmId, tagId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Deletes a tag; it is removed from the lots that had it.</summary>
    [HttpDelete("{tagId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteTag(
        [FromRoute] Guid farmId,
        [FromRoute] Guid tagId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        await _manageLotTagsUseCase.DeleteAsync(farmId, tagId, firebaseUid, cancellationToken);
        return NoContent();
    }

    private ProblemDetails BuildUnauthorizedProblem() => new()
    {
        Status = StatusCodes.Status401Unauthorized,
        Title = "No autorizado",
        Detail = "No se pudo obtener el identificador de usuario del token.",
        Instance = HttpContext.Request.Path
    };
}
