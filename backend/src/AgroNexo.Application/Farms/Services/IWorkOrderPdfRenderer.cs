using AgroNexo.Application.Farms.DTOs;

namespace AgroNexo.Application.Farms.Services;

/// <summary>Lo que va impreso en el PDF de una orden.</summary>
public sealed record WorkOrderPdfModel(string FarmName, string? Locality, FarmActivityDetailResponse Order, DateOnly PrintedOn);

/// <summary>
/// Arma el PDF de una orden para imprimir o mandar (la implementación vive en Infrastructure).
/// </summary>
public interface IWorkOrderPdfRenderer
{
    byte[] Render(WorkOrderPdfModel model);
}
