using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.UseCases;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// The accountant's portfolio (M14.5): every CUIT of the active farms where the accountant is a member, with the tax
/// traffic light, the month's documents, the next deadline and the monthly close, plus the alerts in order. Only for
/// professionals with the accountant role (others: 403).
/// </summary>
[Route("api/v1/accountant/portfolio")]
[Authorize(Policy = "Authenticated")]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
public class AccountantPortfolioController : ApiControllerBase
{
    private readonly IGetAccountantPortfolioUseCase _useCase;

    public AccountantPortfolioController(IGetAccountantPortfolioUseCase useCase)
    {
        _useCase = useCase;
    }

    /// <summary>The portfolio for a month (<c>AAAA-MM</c>; default: the previous month, the one being closed).</summary>
    [HttpGet]
    [ProducesResponseType(typeof(AccountantPortfolioResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Get([FromQuery] string? month, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid)
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "No autorizado",
                Detail = "No se pudo obtener el identificador de usuario del token.",
                Instance = HttpContext.Request.Path
            });

        return Ok(await _useCase.ExecuteAsync(month, uid, cancellationToken));
    }
}
