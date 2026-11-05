using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Work order seen by the contractor through its shared link, without an account. The token is the only credential:
/// an unknown, expired or revoked link, or an order already completed, answers 404. Rate limited per IP.
/// </summary>
[Route("api/v1/public/work-orders/{token}")]
[AllowAnonymous]
[EnableRateLimiting(PublicWorkOrdersRateLimit.PolicyName)]
public class PublicWorkOrdersController : ApiControllerBase
{
    private readonly IManageWorkOrderShareLinksUseCase _manageWorkOrderShareLinksUseCase;

    public PublicWorkOrdersController(IManageWorkOrderShareLinksUseCase manageWorkOrderShareLinksUseCase)
    {
        _manageWorkOrderShareLinksUseCase = manageWorkOrderShareLinksUseCase;
    }

    /// <summary>The order: what, where, with which inputs and for when.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PublicWorkOrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> GetWorkOrder([FromRoute] string token, CancellationToken cancellationToken)
    {
        return Ok(await _manageWorkOrderShareLinksUseCase.GetAsync(token, cancellationToken));
    }

    /// <summary>"Started" / "Finished": progress with hectares and, when finished, the applied doses.</summary>
    [HttpPost("progress")]
    [ProducesResponseType(typeof(PublicWorkOrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> ReportProgress(
        [FromRoute] string token,
        [FromBody] PublicWorkOrderProgressRequest request,
        CancellationToken cancellationToken)
    {
        return Ok(await _manageWorkOrderShareLinksUseCase.ReportProgressAsync(token, request, cancellationToken));
    }
}

/// <summary>Límite de pedidos de los endpoints públicos de órdenes, por IP.</summary>
public static class PublicWorkOrdersRateLimit
{
    public const string PolicyName = "public-work-orders";
    public const int DefaultPermitsPerMinute = 30;
}
