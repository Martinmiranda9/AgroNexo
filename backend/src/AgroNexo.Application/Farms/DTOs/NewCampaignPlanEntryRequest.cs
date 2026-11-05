using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Alta de un cultivo en el plan de la campaña: el plan más el lote en el que va.
/// </summary>
public class NewCampaignPlanEntryRequest : CampaignPlanEntryRequest
{
    [Required(ErrorMessage = "El lote es obligatorio.")]
    public Guid? LotId { get; set; }
}
