using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Plan of a campaign per lot: crop (first or second), variety, seeding rate, planned hectares and dates, and how much was
/// sown against it (from the lot's sowing activities in progress or completed). The whole team reads it; the owner
/// producer or the team's agronomist create and edit it; changing the crop of a lot already sown, or removing it, is only
/// for the owner. A farm the caller cannot access answers 404; another team member trying to edit answers 403.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/campaigns/{campaignId:guid}")]
public class CampaignPlanController : ApiControllerBase
{
    private readonly IManageCampaignPlanUseCase _manageCampaignPlanUseCase;

    public CampaignPlanController(IManageCampaignPlanUseCase manageCampaignPlanUseCase)
    {
        _manageCampaignPlanUseCase = manageCampaignPlanUseCase;
    }

    /// <summary>One row per active lot with its planned crops, totals per crop and the varieties already used in the farm.</summary>
    [HttpGet("plan")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(CampaignPlanResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPlan([FromRoute] Guid farmId, [FromRoute] Guid campaignId, CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageCampaignPlanUseCase.GetAsync(farmId, campaignId, firebaseUid, cancellationToken));
    }

    /// <summary>Planned against sown hectares: total, per crop and per crop of each lot.</summary>
    [HttpGet("plan-progress")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(CampaignPlanProgressResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPlanProgress([FromRoute] Guid farmId, [FromRoute] Guid campaignId, CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageCampaignPlanUseCase.GetProgressAsync(farmId, campaignId, firebaseUid, cancellationToken));
    }

    /// <summary>
    /// Suggested plan based on another campaign (the previous one by default): soybean ↔ corn rotation, dates moved one
    /// year, skipping the slots already planned. Saves nothing. Returns 400 if the source is the same campaign.
    /// </summary>
    [HttpGet("plan/suggestions")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(CampaignPlanSuggestionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPlanSuggestion(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromQuery] Guid? sourceCampaignId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageCampaignPlanUseCase.GetSuggestionAsync(farmId, campaignId, sourceCampaignId, firebaseUid, cancellationToken));
    }

    /// <summary>Plans a crop in a lot. Returns 409 if the lot already has a crop in that slot (first or second).</summary>
    [HttpPost("plan")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(CampaignPlanEntryResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddPlanEntry(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromBody] NewCampaignPlanEntryRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var entry = await _manageCampaignPlanUseCase.AddAsync(farmId, campaignId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetPlan), new { farmId, campaignId }, entry);
    }

    /// <summary>Plans several crops at once (for example, from the suggested plan): all of them or none.</summary>
    [HttpPost("plan/batch")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<CampaignPlanEntryResponse>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddPlanEntries(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromBody] CampaignPlanBatchRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var entries = await _manageCampaignPlanUseCase.AddBatchAsync(farmId, campaignId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetPlan), new { farmId, campaignId }, entries);
    }

    /// <summary>
    /// Replaces the plan of a crop. Returns 403 if a team member changes the crop of a lot already sown, and 409 if the
    /// new slot (first or second) is taken.
    /// </summary>
    [HttpPut("plan/{lotCropId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(CampaignPlanEntryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdatePlanEntry(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromRoute] Guid lotCropId,
        [FromBody] CampaignPlanEntryRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageCampaignPlanUseCase.UpdateAsync(farmId, campaignId, lotCropId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Removes a crop from the plan. Returns 403 if a team member removes a crop already sown.</summary>
    [HttpDelete("plan/{lotCropId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeletePlanEntry(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromRoute] Guid lotCropId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        await _manageCampaignPlanUseCase.DeleteAsync(farmId, campaignId, lotCropId, firebaseUid, cancellationToken);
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
