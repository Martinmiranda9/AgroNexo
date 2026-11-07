using System.ComponentModel.DataAnnotations;

namespace AgroNexo.Application.Farms.DTOs;

/// <summary>Alta o cambio de nombre de una etiqueta de lotes del campo.</summary>
public class LotTagRequest
{
    [Required(ErrorMessage = "El nombre de la etiqueta es obligatorio.")]
    [MaxLength(50, ErrorMessage = "El nombre de la etiqueta no puede superar los 50 caracteres.")]
    public string Name { get; set; } = string.Empty;
}
