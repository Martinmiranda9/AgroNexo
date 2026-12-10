using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Tax data of a farm (M14.1): the CUITs that run it and their share. Only the owner producer and the team accountant
/// read and edit it; other team members answer 403 and a farm the caller cannot access answers 404. An archived farm is
/// read-only.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/tax-entities")]
public class FarmTaxEntitiesController : ApiControllerBase
{
    private readonly IManageFarmTaxEntitiesUseCase _manageFarmTaxEntitiesUseCase;
    private readonly IManageTaxStatusUseCase _manageTaxStatusUseCase;

    public FarmTaxEntitiesController(
        IManageFarmTaxEntitiesUseCase manageFarmTaxEntitiesUseCase,
        IManageTaxStatusUseCase manageTaxStatusUseCase)
    {
        _manageFarmTaxEntitiesUseCase = manageFarmTaxEntitiesUseCase;
        _manageTaxStatusUseCase = manageTaxStatusUseCase;
    }

    /// <summary>CUITs of the farm, largest share first, each with its tax traffic light (M14.2).</summary>
    [HttpGet]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<FarmTaxEntityResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTaxEntities([FromRoute] Guid farmId, CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmTaxEntitiesUseCase.ListAsync(farmId, firebaseUid, cancellationToken));
    }

    /// <summary>
    /// Adds a CUIT to the farm (share defaults to 100 %). If the producer already has that CUIT from another farm, it is
    /// reused and its data updated. Returns 400 for an invalid CUIT or if the shares add up to more than 100 %, and 409 if
    /// the CUIT is already in the farm.
    /// </summary>
    [HttpPost]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmTaxEntityResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddTaxEntity(
        [FromRoute] Guid farmId,
        [FromBody] FarmTaxEntityRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var taxEntity = await _manageFarmTaxEntitiesUseCase.AddAsync(farmId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetTaxEntities), new { farmId }, taxEntity);
    }

    /// <summary>Updates a CUIT of the farm and its share. Returns 409 if the new number is another CUIT of the producer.</summary>
    [HttpPut("{taxEntityId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(FarmTaxEntityResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateTaxEntity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid taxEntityId,
        [FromBody] FarmTaxEntityRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageFarmTaxEntitiesUseCase.UpdateAsync(farmId, taxEntityId, request, firebaseUid, cancellationToken));
    }

    /// <summary>Removes the CUIT from the farm; its data stays with the producer.</summary>
    [HttpDelete("{taxEntityId:guid}")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveTaxEntity(
        [FromRoute] Guid farmId,
        [FromRoute] Guid taxEntityId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        await _manageFarmTaxEntitiesUseCase.RemoveAsync(farmId, taxEntityId, firebaseUid, cancellationToken);
        return NoContent();
    }

    /// <summary>Tax status checks of a CUIT of the farm (SISA, RENSPA, electronic address), newest first.</summary>
    [HttpGet("{taxEntityId:guid}/status-records")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(IReadOnlyList<TaxStatusRecordResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetStatusRecords(
        [FromRoute] Guid farmId,
        [FromRoute] Guid taxEntityId,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        return Ok(await _manageTaxStatusUseCase.GetHistoryAsync(farmId, taxEntityId, firebaseUid, cancellationToken));
    }

    /// <summary>
    /// Records a manual tax status check and returns the CUIT's traffic light with it. Returns 400 for a check date in
    /// the future.
    /// </summary>
    [HttpPost("{taxEntityId:guid}/status-records")]
    [Authorize(Policy = "Authenticated")]
    [ProducesResponseType(typeof(TaxStatusSummaryResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddStatusRecord(
        [FromRoute] Guid farmId,
        [FromRoute] Guid taxEntityId,
        [FromBody] TaxStatusRecordRequest request,
        CancellationToken cancellationToken)
    {
        var firebaseUid = CurrentFirebaseUid;
        if (string.IsNullOrWhiteSpace(firebaseUid))
            return Unauthorized(BuildUnauthorizedProblem());

        var status = await _manageTaxStatusUseCase.RecordAsync(farmId, taxEntityId, request, firebaseUid, cancellationToken);
        return CreatedAtAction(nameof(GetStatusRecords), new { farmId, taxEntityId }, status);
    }

    private ProblemDetails BuildUnauthorizedProblem() => new()
    {
        Status = StatusCodes.Status401Unauthorized,
        Title = "No autorizado",
        Detail = "No se pudo obtener el identificador de usuario del token.",
        Instance = HttpContext.Request.Path
    };
}
