using System.ComponentModel.DataAnnotations;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Taxes.DTOs;

/// <summary>Los datos de un documento del mes, con o sin archivo.</summary>
public class TaxDocumentRequest
{
    /// <summary>Mes al que pertenece, <c>AAAA-MM</c>; si no viene, el mes en curso.</summary>
    public string? Month { get; set; }

    [Required(ErrorMessage = "El tipo de documento es obligatorio.")]
    public TaxDocumentType? Type { get; set; }

    /// <summary>Qué es en concreto; obligatorio cuando el tipo es "Otro".</summary>
    [MaxLength(200, ErrorMessage = "La descripción no puede superar los 200 caracteres.")]
    public string? Description { get; set; }

    /// <summary>Lo esperado del mes que cubre; si no viene, el primero del mismo tipo que falte.</summary>
    public Guid? ChecklistItemId { get; set; }

    public Guid? CampaignId { get; set; }
    public Guid? LotId { get; set; }
}

/// <summary>El archivo que se sube, ya leído por el controller.</summary>
public sealed record TaxDocumentUpload(Stream Content, string? FileName, long Length);

public class ReviewTaxDocumentRequest
{
    [Required(ErrorMessage = "Falta decir si queda revisado.")]
    public bool? Reviewed { get; set; }
}

public class DocumentChecklistItemRequest
{
    [Required(ErrorMessage = "El tipo de documento es obligatorio.")]
    public TaxDocumentType? Type { get; set; }

    [MaxLength(100, ErrorMessage = "La descripción no puede superar los 100 caracteres.")]
    public string? Description { get; set; }
}

public class TaxDocumentResponse
{
    public Guid Id { get; set; }
    public string Month { get; set; } = string.Empty;
    public TaxDocumentType Type { get; set; }
    public string? Description { get; set; }
    public Guid? ChecklistItemId { get; set; }
    public Guid? CampaignId { get; set; }
    public Guid? LotId { get; set; }
    public bool HasFile { get; set; }
    public string? FileName { get; set; }
    public string? ContentType { get; set; }
    public long? SizeBytes { get; set; }
    public TaxDocumentStatus Status { get; set; }
    public TaxStatusAuthorResponse ReceivedBy { get; set; } = new();

    /// <summary>Cuándo se cargó (UTC).</summary>
    public DateTime ReceivedAt { get; set; }

    public DateTime? ReviewedAt { get; set; }
}

/// <summary>Lo que se espera ese mes y si ya llegó.</summary>
public class ExpectedDocumentResponse
{
    public Guid Id { get; set; }
    public TaxDocumentType Type { get; set; }
    public string? Description { get; set; }
    public bool Received { get; set; }

    /// <summary>Los documentos del mes que lo cubren.</summary>
    public List<Guid> DocumentIds { get; set; } = new();
}

/// <summary>El cierre del mes que lleva el contador.</summary>
public class MonthlyCloseResponse
{
    public MonthlyCloseStatus Status { get; set; } = MonthlyCloseStatus.Pending;

    /// <summary>Cuándo cambió por última vez (UTC); <c>null</c> si nunca se tocó.</summary>
    public DateTime? ChangedAt { get; set; }
}

public class MonthlyCloseRequest
{
    [Required(ErrorMessage = "El estado del cierre es obligatorio.")]
    public MonthlyCloseStatus? Status { get; set; }
}

/// <summary>Los documentos de un CUIT en un mes: lo esperado, lo recibido y lo que falta.</summary>
public class TaxDocumentMonthResponse
{
    public string Month { get; set; } = string.Empty;

    /// <summary>El mes en curso, para no ofrecer meses que todavía no empezaron.</summary>
    public string CurrentMonth { get; set; } = string.Empty;

    public List<ExpectedDocumentResponse> Expected { get; set; } = new();
    public List<TaxDocumentResponse> Documents { get; set; } = new();
    public int ExpectedCount { get; set; }
    public int ReceivedCount { get; set; }
    public int MissingCount { get; set; }

    /// <summary>El cierre del mes; con el mes cerrado, sus documentos no cambian.</summary>
    public MonthlyCloseResponse Close { get; set; } = new();
}

/// <summary>Un archivo para descargar.</summary>
public sealed record TaxDocumentFile(Stream Content, string ContentType, string FileName);
