using AgroNexo.Application.Common.Models;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Activities, work orders and team tasks of a farm (sowing, spraying, visits…) with date and status. The whole team reads
/// and records activities and tasks; agronomic orders (assignee, planned date or inputs) are created by the owner or the
/// agronomist. The owner or the author edits or deletes one; the assignee can also change its status. A farm the caller
/// cannot access answers 404.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/activities")]
public class FarmActivitiesController : ApiControllerBase
{
    private readonly IManageFarmActivitiesUseCase _manageFarmActivitiesUseCase;
    private readonly IManageWorkOrderShareLinksUseCase _manageWorkOrderShareLinksUseCase;
    private readonly IExportWorkOrderPdfUseCase _exportWorkOrderPdfUseCase;

    public FarmActivitiesController(
        IManageFarmActivitiesUseCase manageFarmActivitiesUseCase,
        IManageWorkOrderShareLinksUseCase manageWorkOrderShareLinksUseCase,
        IExportWorkOrderPdfUseCase exportWorkOrderPdfUseCase)
    {
        _manageFarmActivitiesUseCase = manageFarmActivitiesUseCase;
        _manageWorkOrderShareLinksUseCase = manageWorkOrderShareLinksUseCase;
        _exportWorkOrderPdfUseCase = exportWorkOrderPdfUseCase;
    }

    /// <summary>
    /// Paginated activities, orders and tasks the caller can see (private tasks of others are left out), newest first.
    /// Filters: campaign, lot, status, type, assignee and a planned-date range (for the agenda).
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(PagedResult<FarmActivityResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetActivities(
        [FromRoute] Guid farmId,
        [FromQuery] FarmActivityFilterRequest filter,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmActivitiesUseCase.ListAsync(farmId, filter, firebaseUid, cancellationToken));
    }

    /// <summary>Records an activity. Without a campaign, it takes the one that contains its date.</summary>
    [HttpPost]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmActivityResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateActivity(
        [FromRoute] Guid farmId,
        [FromBody] FarmActivityRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var activity = await _manageFarmActivitiesUseCase.CreateAsync(farmId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetActivities), new { farmId }, activity);
    }

    /// <summary>Detail of an order or task: lot outline, inputs, execution and status history. A private task of someone else answers 404.</summary>
    [HttpGet("{activityId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmActivityDetailResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetActivity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmActivitiesUseCase.GetAsync(farmId, activityId, firebaseUid, cancellationToken));
    }

    /// <summary>Edits an activity, order or task (not its status). Returns 403 if the caller is neither the owner nor the author.</summary>
    [HttpPut("{activityId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmActivityResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateActivity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        [FromBody] FarmActivityRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmActivitiesUseCase.UpdateAsync(farmId, activityId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Completes an order with what was actually done (date, hectares, applied doses). Owner, author or assignee.</summary>
    [HttpPost("{activityId:guid}/execution")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmActivityResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ExecuteActivity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        [FromBody] ExecuteFarmActivityRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmActivitiesUseCase.ExecuteAsync(farmId, activityId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Copies an order for another lot, as Planned. Owner or agronomist.</summary>
    [HttpPost("{activityId:guid}/duplicates")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmActivityResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DuplicateActivity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        [FromBody] DuplicateFarmActivityRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var copy = await _manageFarmActivitiesUseCase.DuplicateAsync(farmId, activityId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetActivity), new { farmId, activityId = copy.Id }, copy);
    }

    /// <summary>The order as a printable PDF, for whoever can see it.</summary>
    [HttpGet("{activityId:guid}/pdf")]
    [Authorize(Policy = "Authenticated")]
    [Produces("application/pdf")]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DownloadActivityPdf(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var file = await _exportWorkOrderPdfUseCase.ExportAsync(farmId, activityId, firebaseUid, cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }

    /// <summary>
    /// New read-only link for the contractor (<c>/o/{token}</c>); previous links of the order stop working. Owner or author.
    /// </summary>
    [HttpPost("{activityId:guid}/share-links")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(WorkOrderShareLinkResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateShareLink(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var link = await _manageWorkOrderShareLinksUseCase.CreateAsync(farmId, activityId, firebaseUid, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, link);
    }

    /// <summary>Changes the status. Returns 403 if the caller is not the owner, the author or the assignee.</summary>
    [HttpPatch("{activityId:guid}/status")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmActivityResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateActivityStatus(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        [FromBody] UpdateFarmActivityStatusRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmActivitiesUseCase.UpdateStatusAsync(farmId, activityId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Deletes an activity. Returns 403 if the caller is neither the owner nor the author.</summary>
    [HttpDelete("{activityId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteActivity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid activityId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        await _manageFarmActivitiesUseCase.DeleteAsync(farmId, activityId, firebaseUid, cancellationToken);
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
