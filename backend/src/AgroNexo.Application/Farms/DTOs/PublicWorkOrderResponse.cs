using AgroNexo.Application.Common.DTOs;
using AgroNexo.Domain.Enums;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Orden como la ve el contratista desde el link, sin cuenta: qué, dónde, con qué y para cuándo. No incluye datos del
/// equipo ni del productor más allá del nombre del campo.
/// </summary>
public class PublicWorkOrderResponse
{
    public string FarmName { get; set; } = string.Empty;
    public string? Locality { get; set; }
    public FarmActivityType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Notes { get; set; }
    public FarmActivityStatus Status { get; set; }
    public DateOnly Date { get; set; }
    public DateOnly? PlannedDate { get; set; }
    public string? AssigneeName { get; set; }
    public string? LotName { get; set; }
    public decimal? LotHectares { get; set; }
    public List<CoordinateDto> LotBoundaryCoordinates { get; set; } = new();
    public List<FarmActivityInputResponse> Inputs { get; set; } = new();
    public decimal? HectaresWorked { get; set; }
    public DateTime ExpiresAt { get; set; }
}
