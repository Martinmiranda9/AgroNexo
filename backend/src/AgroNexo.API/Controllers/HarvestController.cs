using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Yield per lot of a campaign: harvested hectares, production (kg) and kg/ha of each planned crop, against the expected
/// yield. It comes from the completed harvest orders with production, or from a manual load, which wins. The whole team
/// reads it; the owner producer or the team's agronomist load it by hand. A farm the caller cannot access answers 404;
/// another team member trying to load it answers 403; an archived farm is read-only (400).
/// </summary>
[Route("api/v1/farms/{farmId:guid}/campaigns/{campaignId:guid}/harvest")]
public class HarvestController : ApiControllerBase
{
    private readonly IManageHarvestUseCase _manageHarvestUseCase;

    public HarvestController(IManageHarvestUseCase manageHarvestUseCase)
    {
        _manageHarvestUseCase = manageHarvestUseCase;
    }

    /// <summary>One row per planned crop (lot, crop, ha, kg, kg/ha) and totals per crop.</summary>
    [HttpGet]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(CampaignHarvestResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHarvest([FromRoute] Guid farmId, [FromRoute] Guid campaignId, CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageHarvestUseCase.GetAsync(farmId, campaignId, firebaseUid, cancellationToken));
    }

    /// <summary>
    /// Loads or corrects the harvest of a crop by hand (total kg or kg/ha, one of them). It replaces what the harvest
    /// orders add up.
    /// </summary>
    [HttpPut("{lotCropId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(HarvestEntryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RecordHarvest(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromRoute] Guid lotCropId,
        [FromBody] HarvestRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageHarvestUseCase.RecordAsync(farmId, campaignId, lotCropId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Removes the manual load: the crop goes back to adding up its harvest orders. Returns the updated row.</summary>
    [HttpDelete("{lotCropId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(HarvestEntryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ClearHarvest(
        [FromRoute] Guid farmId,
        [FromRoute] Guid campaignId,
        [FromRoute] Guid lotCropId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageHarvestUseCase.ClearAsync(farmId, campaignId, lotCropId, firebaseUid, cancellationToken));
    }

    private ProblemDetails BuildUnauthorizedProblem() => new()
    {
        Status = StatusCodes.Status401Unauthorized,
        Title = "No autorizado",
        Detail = "No se pudo obtener el identificador de usuario del token.",
        Instance = HttpContext.Request.Path
    };
}
