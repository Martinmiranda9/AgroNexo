namespace AgroNexo.Application.Farms.DTOs;

/// <summary>
/// De dónde sale el rinde de un cultivo: todavía no hay, de las órdenes de cosecha finalizadas o cargado a mano (que
/// manda sobre las órdenes).
/// </summary>
public enum HarvestSource
{
    None = 0,
    Orders = 1,
    Manual = 2
}
