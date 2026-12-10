using AgroNexo.Application.Taxes.DTOs;
using AgroNexo.Application.Taxes.UseCases;
using AgroNexo.Domain.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AgroNexo.API.Controllers;

/// <summary>
/// Monthly documents of a CUIT of the farm (M14.4): what the accountant expects each month, what was received (with a
/// file, or marked received by the accountant) and what is missing. Only the owner producer and the team accountant
/// read and edit them (other members: 403; no access to the farm: 404); marking received without a file and reviewing
/// are for the accountant only. An archived farm is read-only.
/// </summary>
[Route("api/v1/farms/{farmId:guid}/tax-entities/{taxEntityId:guid}")]
[Authorize(Policy = "Authenticated")]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
public class TaxDocumentsController : ApiControllerBase
{
    /// <summary>The file plus the rest of the form.</summary>
    private const long MaxRequestBytes = TaxDocumentFileRules.MaxBytes + 64 * 1024;

    private readonly IManageTaxDocumentsUseCase _useCase;

    public TaxDocumentsController(IManageTaxDocumentsUseCase useCase)
    {
        _useCase = useCase;
    }

    /// <summary>Documents of a month (<c>AAAA-MM</c>; default: the current one) with what is expected and missing.</summary>
    [HttpGet("documents")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetMonth([FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromQuery] string? month, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.GetMonthAsync(farmId, taxEntityId, month, uid, cancellationToken));
    }

    /// <summary>Uploads a document with its file (PDF, JPG or PNG, up to 10 MB), as multipart/form-data.</summary>
    [HttpPost("documents")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(MaxRequestBytes)]
    [RequestFormLimits(MultipartBodyLengthLimit = MaxRequestBytes)]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Upload(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromForm] TaxDocumentRequest request, IFormFile? file,
        CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        if (file == null || file.Length == 0)
            return BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Falta el archivo",
                Detail = "Elegí el archivo del documento (PDF, JPG o PNG de hasta 10 MB).",
                Instance = HttpContext.Request.Path
            });

        await using var content = file.OpenReadStream();
        var month = await _useCase.UploadAsync(
            farmId, taxEntityId, request, new TaxDocumentUpload(content, file.FileName, file.Length), uid, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, month);
    }

    /// <summary>The accountant marks a document as received without a file.</summary>
    [HttpPost("documents/received")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> MarkReceived(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromBody] TaxDocumentRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        var month = await _useCase.MarkReceivedAsync(farmId, taxEntityId, request, uid, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, month);
    }

    /// <summary>The accountant marks a document as reviewed, or undoes it.</summary>
    [HttpPatch("documents/{documentId:guid}/review")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Review(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid documentId,
        [FromBody] ReviewTaxDocumentRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.ReviewAsync(farmId, taxEntityId, documentId, request, uid, cancellationToken));
    }

    /// <summary>Deletes a document that is not reviewed, with its file.</summary>
    [HttpDelete("documents/{documentId:guid}")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid documentId, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.DeleteAsync(farmId, taxEntityId, documentId, uid, cancellationToken));
    }

    /// <summary>Downloads the file of a document.</summary>
    [HttpGet("documents/{documentId:guid}/file")]
    [ProducesResponseType(typeof(FileStreamResult), StatusCodes.Status200OK)]
    public async Task<IActionResult> Download(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid documentId, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        var file = await _useCase.DownloadAsync(farmId, taxEntityId, documentId, uid, cancellationToken);
        return File(file.Content, file.ContentType, file.FileName);
    }

    /// <summary>Adds something expected every month, from the current month on.</summary>
    [HttpPost("expected-documents")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> AddExpected(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromBody] DocumentChecklistItemRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        var month = await _useCase.AddExpectedAsync(farmId, taxEntityId, request, uid, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, month);
    }

    [HttpPut("expected-documents/{itemId:guid}")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateExpected(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid itemId,
        [FromBody] DocumentChecklistItemRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.UpdateExpectedAsync(farmId, taxEntityId, itemId, request, uid, cancellationToken));
    }

    /// <summary>Stops expecting it from the current month on; past months do not change.</summary>
    [HttpDelete("expected-documents/{itemId:guid}")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> RemoveExpected(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] Guid itemId, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.RemoveExpectedAsync(farmId, taxEntityId, itemId, uid, cancellationToken));
    }

    /// <summary>The accountant moves the month (<c>AAAA-MM</c>) to pending, in review or closed, or reopens it.</summary>
    [HttpPut("monthly-closes/{month}")]
    [ProducesResponseType(typeof(TaxDocumentMonthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ChangeClose(
        [FromRoute] Guid farmId, [FromRoute] Guid taxEntityId, [FromRoute] string month,
        [FromBody] MonthlyCloseRequest request, CancellationToken cancellationToken)
    {
        if (CurrentFirebaseUid is not { Length: > 0 } uid) return Unauthorized(UnauthorizedProblem());
        return Ok(await _useCase.ChangeCloseAsync(farmId, taxEntityId, month, request, uid, cancellationToken));
    }

    private ProblemDetails UnauthorizedProblem() => new()
    {
        Status = StatusCodes.Status401Unauthorized,
        Title = "No autorizado",
        Detail = "No se pudo obtener el identificador de usuario del token.",
        Instance = HttpContext.Request.Path
    };
}
