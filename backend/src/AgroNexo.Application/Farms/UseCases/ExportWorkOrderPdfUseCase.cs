using AgroNexo.Application.Farms.Services;

namespace AgroNexo.Application.Farms.UseCases;

/// <summary>
/// "Descargar orden": el detalle de la orden en PDF, con los mismos permisos que verla.
/// </summary>
public class ExportWorkOrderPdfUseCase : IExportWorkOrderPdfUseCase
{
    private readonly IFarmAccessService _farmAccessService;
    private readonly IManageFarmActivitiesUseCase _manageFarmActivitiesUseCase;
    private readonly IWorkOrderPdfRenderer _renderer;
    private readonly TimeProvider _clock;

    public ExportWorkOrderPdfUseCase(
        IFarmAccessService farmAccessService,
        IManageFarmActivitiesUseCase manageFarmActivitiesUseCase,
        IWorkOrderPdfRenderer renderer,
        TimeProvider clock)
    {
        _farmAccessService = farmAccessService;
        _manageFarmActivitiesUseCase = manageFarmActivitiesUseCase;
        _renderer = renderer;
        _clock = clock;
    }

    public async Task<FileDownload> ExportAsync(Guid farmId, Guid activityId, string firebaseUid, CancellationToken cancellationToken = default)
    {
        var access = await _farmAccessService.GetAccessAsync(farmId, firebaseUid, cancellationToken);
        var order = await _manageFarmActivitiesUseCase.GetAsync(farmId, activityId, firebaseUid, cancellationToken);
        var today = FarmCalendar.Today(_clock);

        var content = _renderer.Render(new WorkOrderPdfModel(access.Farm.Name, access.Farm.Locality, order, today));
        return new FileDownload(content, "application/pdf", $"orden-{order.Date:yyyy-MM-dd}-{order.Id.ToString("N")[..8]}.pdf");
    }
}
