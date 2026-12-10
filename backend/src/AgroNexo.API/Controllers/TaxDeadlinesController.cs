using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Tax deadlines of a CUIT of the farm (M14.3): recurring templates and the deadlines they generate. Only the owner
/// producer and the team accountant read and edit them (other members: 403; no access to the farm: 404). An archived
/// farm is read-only.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/tax-entities/{taxEntityId:guid}")]
[Authorize(Policy = "Authenticated")]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
public class TaxDeadlinesController : ApiControllerBase
{
    private readonly IManageTaxDeadlinesUseCase _useCase;

    public TaxDeadlinesController(IManageTaxDeadlinesUseCase useCase)
    {
        _useCase = useCase;
    }

    /// <summary>Active deadline templates of the CUIT.</summary>
    [HttpGet("deadline-templates")]
    [ProducesResponseType(typeof(IReadOnlyList<TaxDeadlineTemplateResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTemplates([FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.ListTemplatesAsync(farmId, taxEntityId, uid, cancellationToken));
    }

    /// <summary>Creates a template and generates its deadlines for the next 90 days.</summary>
    [HttpPost("deadline-templates")]
    [ProducesResponseType(typeof(TaxDeadlineTemplateResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateTemplate(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromBody] TaxDeadlineTemplateRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        var template = await _useCase.CreateTemplateAsync(farmId, taxEntityId, request, uid, cancellationToken);
        return CreatedAtAction(nameof(GetTemplates), new { farmId, taxEntityId }, template);
    }

    /// <summary>Updates a template; pending deadlines from today on are rebuilt.</summary>
    [HttpPut("deadline-templates/{templateId:guid}")]
    [ProducesResponseType(typeof(TaxDeadlineTemplateResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateTemplate(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid templateId,
        [FromBody] TaxDeadlineTemplateRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.UpdateTemplateAsync(farmId, taxEntityId, templateId, request, uid, cancellationToken));
    }

    /// <summary>Deletes a template and its pending deadlines from today on.</summary>
    [HttpDelete("deadline-templates/{templateId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteTemplate(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid templateId, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        await _useCase.DeleteTemplateAsync(farmId, taxEntityId, templateId, uid, cancellationToken);
        return NoContent();
    }

    /// <summary>Deadlines in the range (default: this month to 90 days ahead) plus overdue pending ones, by date.</summary>
    [HttpGet("deadlines")]
    [ProducesResponseType(typeof(IReadOnlyList<TaxDeadlineResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetDeadlines(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromQuery] TaxDeadlineFilterRequest filter, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.ListDeadlinesAsync(farmId, taxEntityId, filter, uid, cancellationToken));
    }

    /// <summary>Marks a deadline as pending, filed or paid.</summary>
    [HttpPatch("deadlines/{deadlineId:guid}/status")]
    [ProducesResponseType(typeof(TaxDeadlineResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangeStatus(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid deadlineId,
        [FromBody] UpdateTaxDeadlineStatusRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.ChangeStatusAsync(farmId, taxEntityId, deadlineId, request, uid, cancellationToken));
    }

    private ProblemDetails UnauthorizedProblem() => new()
    {
        Status = StatusCodes.Status401Unauthorized,
        Title = "No autorizado",
        Detail = "No se pudo obtener el identificador de usuario del token.",
        Instance = HttpContext.Request.Path
    };
}
