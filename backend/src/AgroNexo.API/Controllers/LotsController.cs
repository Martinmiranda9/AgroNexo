using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Lots of a farm and their crops per campaign. The whole team reads them; the owner producer or the team's agronomist
/// create them (one by one or importing several) and correct them (name, hectares or the shape drawn on the map) and set
/// their tags; only the owner removes, splits and merges lots and manages crops. A farm the caller cannot access answers
/// 404; another team member trying to edit answers 403.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/lots")]
public class LotsController : ApiControllerBase
{
    private readonly IManageLotsUseCase _manageLotsUseCase;
    private readonly IManageLotTagsUseCase _manageLotTagsUseCase;

    public LotsController(IManageLotsUseCase manageLotsUseCase, IManageLotTagsUseCase manageLotTagsUseCase)
    {
        _manageLotsUseCase = manageLotsUseCase;
        _manageLotTagsUseCase = manageLotTagsUseCase;
    }

    /// <summary>Active lots of the farm with their crops of every campaign.</summary>
    [HttpGet]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<LotResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetLots([FromRoute] Guid farmId, CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageLotsUseCase.ListAsync(farmId, firebaseUid, cancellationToken));
    }

    /// <summary>
    /// Creates a lot with its declared hectares and, optionally, its location drawn on the map (visual reference only:
    /// it does not change the hectares). Returns 400 if the drawn border crosses itself; 409 if the name is taken.
    /// </summary>
    [HttpPost]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(LotResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateLot(
        [FromRoute] Guid farmId,
        [FromBody] LotRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var lot = await _manageLotsUseCase.CreateAsync(farmId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetLots), new { farmId }, lot);
    }

    /// <summary>
    /// Creates several lots at once (for example the polygons of a KMZ/KML read in the browser): all of them or none.
    /// Same rules as creating one lot; returns 409 if a name is taken or repeated in the batch.
    /// </summary>
    [HttpPost("batch")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<LotResponse>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> ImportLots(
        [FromRoute] Guid farmId,
        [FromBody] ImportLotsRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var lots = await _manageLotsUseCase.ImportAsync(farmId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetLots), new { farmId }, lots);
    }

    /// <summary>
    /// Splits a lot into two new lots (only the owner producer). The new lots start clean and point to the original, which
    /// becomes inactive keeping its crops and activities. Returns 403 for team members and 409 if a name is taken.
    /// </summary>
    [HttpPost("{lotId:guid}/splits")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<LotResponse>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SplitLot(
        [FromRoute] Guid farmId,
        [FromRoute] Guid lotId,
        [FromBody] SplitLotRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var parts = await _manageLotsUseCase.SplitAsync(farmId, lotId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetLots), new { farmId }, parts);
    }

    /// <summary>
    /// Merges two or more neighbouring lots into a new one with the declared hectares (only the owner producer). If every
    /// lot is drawn they must touch and the new lot gets the outer border of their union; otherwise it has no drawing. The
    /// originals become inactive. Returns 400 if the drawn lots do not touch.
    /// </summary>
    [HttpPost("merges")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(LotResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> MergeLots(
        [FromRoute] Guid farmId,
        [FromBody] MergeLotsRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var lot = await _manageLotsUseCase.MergeAsync(farmId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetLots), new { farmId }, lot);
    }

    /// <summary>
    /// Sets the tags of a lot (replaces the previous ones): the owner producer or the team's agronomist. Returns 404 if a
    /// tag is not from this farm.
    /// </summary>
    [HttpPut("{lotId:guid}/tags")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(LotResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetLotTags(
        [FromRoute] Guid farmId,
        [FromRoute] Guid lotId,
        [FromBody] SetLotTagsRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageLotTagsUseCase.SetLotTagsAsync(farmId, lotId, request, firebaseUid, cancellationToken));
    }

    /// <summary>
    /// Replaces a lot: name, declared hectares and location on the map (without a shape, the drawing is removed).
    /// </summary>
    [HttpPut("{lotId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(LotResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateLot(
        [FromRoute] Guid farmId,
        [FromRoute] Guid lotId,
        [FromBody] LotRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageLotsUseCase.UpdateAsync(farmId, lotId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Removes a lot (soft delete: its activities keep its name).</summary>
    [HttpDelete("{lotId:guid}")]
    [Authorize(Policy = "IsProducer")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteLot(
        [FromRoute] Guid farmId,
        [FromRoute] Guid lotId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        await _manageLotsUseCase.DeleteAsync(farmId, lotId, firebaseUid, cancellationToken);
        return NoContent();
    }

    /// <summary>Adds a crop to a lot for a campaign. Returns 409 if that crop is already in the lot for the campaign.</summary>
    [HttpPost("{lotId:guid}/crops")]
    [Authorize(Policy = "IsProducer")]
    [ProducesResponseType(typeof(LotResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddCrop(
        [FromRoute] Guid farmId,
        [FromRoute] Guid lotId,
        [FromBody] LotCropRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var lot = await _manageLotsUseCase.AddCropAsync(farmId, lotId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetLots), new { farmId }, lot);
    }

    /// <summary>Removes a crop from a lot.</summary>
    [HttpDelete("{lotId:guid}/crops/{lotCropId:guid}")]
    [Authorize(Policy = "IsProducer")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveCrop(
        [FromRoute] Guid farmId,
        [FromRoute] Guid lotId,
        [FromRoute] Guid lotCropId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        await _manageLotsUseCase.RemoveCropAsync(farmId, lotId, lotCropId, firebaseUid, cancellationToken);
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
