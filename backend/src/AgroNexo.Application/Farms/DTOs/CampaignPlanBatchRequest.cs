using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// Alta de varios cultivos del plan de una vez (por ejemplo, al usar la campaña anterior como base): todos o ninguno.
/// </summary>
public class CampaignPlanBatchRequest
{
    public const int MaxEntries = 200;

    [Required(ErrorMessage = "Elegí al menos un cultivo para cargar.")]
    [MinLength(1, ErrorMessage = "Elegí al menos un cultivo para cargar.")]
    [MaxLength(MaxEntries, ErrorMessage = "Se pueden cargar hasta 200 cultivos por vez.")]
    public List<NewCampaignPlanEntryRequest> Entries { get; set; } = new();
}
