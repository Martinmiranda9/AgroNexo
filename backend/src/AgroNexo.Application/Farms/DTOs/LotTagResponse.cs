namespace AgroNexo.Application.Farms.DTOs;

/// <summary>Etiqueta de lotes del campo (sin color: se distinguen por el nombre).</summary>
public class LotTagResponse
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
}
