using System.Globalization;
using System.Text;
using AgroNexo.Application.Common.DTOs;
using AgroNexo.Application.Farms.DTOs;
using AgroNexo.Application.Farms.Services;
using AgroNexo.Domain.Enums;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace AgroNexo.Infrastructure.Services;

/// <summary>
/// PDF de una orden con QuestPDF (licencia Community): encabezado con el campo, qué, dónde y para cuándo, el dibujo del
/// lote, los insumos con sus totales, lo ejecutado y el historial de estados. Colores de la paleta verde campo.
/// </summary>
public class QuestPdfWorkOrderRenderer : IWorkOrderPdfRenderer
{
    private const string Pine = "#00311e";
    private const string Field = "#3e7949";
    private const string Muted = "#5b6b60";
    private const string Border = "#d5ddd6";
    private const string Warning = "#9a3412";

    private static readonly CultureInfo Es = CultureInfo.GetCultureInfo("es-AR");

    static QuestPdfWorkOrderRenderer()
    {
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public byte[] Render(WorkOrderPdfModel model)
    {
        var order = model.Order;

        return Document.Create(container => container.Page(page =>
        {
            page.Size(PageSizes.A4);
            page.Margin(36);
            page.DefaultTextStyle(t => t.FontSize(10).FontColor(Pine));

            page.Header().Column(header => ComposeHeader(header, model));

            page.Content().PaddingTop(16).Column(column =>
            {
                column.Spacing(14);

                column.Item().Row(row => ComposeDetails(row, order));

                if (order.Inputs.Count > 0)
                    column.Item().Element(c => InputsTable(c, order));

                if (order.Execution != null)
                    column.Item().Column(executed => ComposeExecution(executed, order.Execution));

                if (order.StatusHistory.Count > 0)
                    column.Item().Column(history => ComposeHistory(history, order.StatusHistory));
            });

            page.Footer().Row(row => ComposeFooter(row, model.PrintedOn));
        })).GeneratePdf();
    }

    private static void ComposeHeader(ColumnDescriptor header, WorkOrderPdfModel model)
    {
        var order = model.Order;

        header.Item().Text(model.FarmName + (model.Locality != null ? $" · {model.Locality}" : string.Empty)).FontColor(Muted);
        header.Item().Text($"{(order.IsWorkOrder ? "Orden de trabajo" : TypeLabel(order.Type))}: {order.Title}").FontSize(18).SemiBold();
        header.Item().PaddingTop(4).Text($"{TypeLabel(order.Type)} · {StatusLabel(order.Status)}").FontColor(Field).SemiBold();
    }

    /// <summary>Qué, dónde y para cuándo y, si el lote está dibujado, su contorno al costado.</summary>
    private static void ComposeDetails(RowDescriptor row, FarmActivityDetailResponse order)
    {
        row.RelativeItem().Column(data =>
        {
            data.Spacing(4);
            Line(data, "Lote", order.Lot != null ? $"{order.Lot.Name} ({Number(order.Lot.Hectares)} ha)" : "Todo el campo");
            Line(data, order.Type == FarmActivityType.Task ? "Vence" : "Planificada", Date(order.PlannedDate));
            Line(data, "Fecha", Date(order.Date));
            Line(data, "Responsable", order.Assignee?.Name ?? "Sin asignar");
            Line(data, "Cargó", order.Author.Name);
            if (order.Notes != null)
                Line(data, "Notas", order.Notes);
        });

        if (order.LotBoundaryCoordinates.Count >= 3)
            row.ConstantItem(180).Height(130).Border(1).BorderColor(Border).Padding(6).Svg(OutlineSvg(order.LotBoundaryCoordinates));
    }

    private static void ComposeExecution(ColumnDescriptor executed, FarmActivityExecutionResponse execution)
    {
        executed.Spacing(4);
        executed.Item().Text("Ejecutado").FontSize(12).SemiBold();
        Line(executed, "Fecha real", Date(execution.ExecutedOn));
        var hectares = execution.ExecutedHectares.HasValue ? $"{Number(execution.ExecutedHectares.Value)} ha" : "—";
        Line(executed, "Hectáreas", hectares + (execution.HectaresDeviateFromPlanned ? $" ({Percent(execution.HectaresDeviation)} contra el lote)" : string.Empty));
        if (execution.Note != null)
            Line(executed, "Nota", execution.Note);
    }

    private static void ComposeHistory(ColumnDescriptor history, IEnumerable<FarmActivityStatusChangeResponse> changes)
    {
        history.Spacing(2);
        history.Item().Text("Historial").FontSize(12).SemiBold();
        foreach (var change in changes)
            history.Item().Text($"{change.ChangedAt.AddHours(-3).ToString("dd/MM/yyyy HH:mm", Es)} · {StatusLabel(change.ToStatus)} · {change.ChangedBy}").FontColor(Muted);
    }

    private static void ComposeFooter(RowDescriptor row, DateOnly printedOn)
    {
        row.RelativeItem().Text($"AgroNexo · impresa el {Date(printedOn)}").FontSize(8).FontColor(Muted);
        row.AutoItem().Text(t =>
        {
            t.DefaultTextStyle(s => s.FontSize(8).FontColor(Muted));
            t.CurrentPageNumber();
            t.Span(" / ");
            t.TotalPages();
        });
    }

    private static void InputsTable(IContainer container, FarmActivityDetailResponse order)
    {
        var executed = order.Inputs.Any(i => i.AppliedDose.HasValue);

        container.Column(column =>
        {
            column.Item().PaddingBottom(4).Text("Insumos").FontSize(12).SemiBold();
            column.Item().Table(table =>
            {
                table.ColumnsDefinition(columns =>
                {
                    columns.RelativeColumn(3);
                    columns.RelativeColumn(2);
                    columns.RelativeColumn(2);
                    columns.RelativeColumn(2);
                    if (executed)
                        columns.RelativeColumn(2);
                });

                table.Header(header =>
                {
                    foreach (var title in new[] { "Producto", "Tipo", "Dosis", "Total" }.Concat(executed ? new[] { "Aplicado" } : Array.Empty<string>()))
                        header.Cell().BorderBottom(1).BorderColor(Border).PaddingVertical(4).Text(title).SemiBold();
                });

                foreach (var input in order.Inputs)
                {
                    Cell(table).Text(input.ProductName);
                    Cell(table).Text(InputTypeLabel(input.Type));
                    Cell(table).Text(Dose(input.Dose, input.DoseUnit));
                    Cell(table).Text(input.TotalAmount.HasValue ? $"{Number(input.TotalAmount.Value)} {TotalUnitLabel(input.TotalUnit)}" : "—");
                    if (executed)
                    {
                        var applied = input.AppliedDose.HasValue ? Dose(input.AppliedDose.Value, input.DoseUnit) : "—";
                        var text = Cell(table).Text(applied + (input.DeviatesFromRecommended ? $" ({Percent(input.Deviation)})" : string.Empty));
                        if (input.DeviatesFromRecommended)
                            text.FontColor(Warning).SemiBold();
                    }
                }
            });
        });
    }

    private static IContainer Cell(TableDescriptor table) => table.Cell().BorderBottom(1).BorderColor(Border).PaddingVertical(4);

    private static void Line(ColumnDescriptor column, string label, string value)
    {
        column.Item().Text(t =>
        {
            t.Span($"{label}: ").FontColor(Muted);
            t.Span(value);
        });
    }

    /// <summary>El contorno del lote como un SVG, escalado a la caja (sin mapa de fondo).</summary>
    private static string OutlineSvg(IReadOnlyList<CoordinateDto> coordinates)
    {
        const double width = 168, height = 118;
        var minX = coordinates.Min(c => c.Longitude);
        var maxX = coordinates.Max(c => c.Longitude);
        var minY = coordinates.Min(c => c.Latitude);
        var maxY = coordinates.Max(c => c.Latitude);
        var scale = Math.Min(width / Math.Max(maxX - minX, 1e-9), height / Math.Max(maxY - minY, 1e-9));
        var offsetX = (width - (maxX - minX) * scale) / 2;
        var offsetY = (height - (maxY - minY) * scale) / 2;

        var points = new StringBuilder();
        foreach (var c in coordinates)
        {
            var x = offsetX + (c.Longitude - minX) * scale;
            var y = offsetY + (maxY - c.Latitude) * scale;
            points.Append(FormattableString.Invariant($"{x:0.##},{y:0.##} "));
        }

        return FormattableString.Invariant(
            $"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {width} {height}\"><polygon points=\"{points.ToString().Trim()}\" fill=\"#e6f0e7\" stroke=\"{Field}\" stroke-width=\"2\"/></svg>");
    }

    private static string Number(decimal value) => value.ToString("#,##0.##", Es);

    private static string Dose(decimal dose, InputDoseUnit unit) => $"{Number(dose)} {DoseUnitLabel(unit)}";

    private static string Percent(decimal? value) => value.HasValue ? (value.Value > 0 ? "+" : string.Empty) + value.Value.ToString("0.#%", Es) : string.Empty;

    private static string Date(DateOnly? date) => date?.ToString("dd/MM/yyyy", Es) ?? "—";

    public static string TypeLabel(FarmActivityType type) => type switch
    {
        FarmActivityType.Sowing => "Siembra",
        FarmActivityType.Spraying => "Pulverización",
        FarmActivityType.Fertilization => "Fertilización",
        FarmActivityType.Harvest => "Cosecha",
        FarmActivityType.Monitoring => "Monitoreo",
        FarmActivityType.Visit => "Visita",
        FarmActivityType.Tillage => "Labranza",
        FarmActivityType.Task => "Tarea",
        _ => "Otra"
    };

    public static string StatusLabel(FarmActivityStatus status) => status switch
    {
        FarmActivityStatus.Planned => "Pendiente",
        FarmActivityStatus.Started => "Inicio",
        FarmActivityStatus.InProgress => "En proceso",
        _ => "Finalizado"
    };

    private static string InputTypeLabel(FarmInputType type) => type switch
    {
        FarmInputType.Herbicide => "Herbicida",
        FarmInputType.Insecticide => "Insecticida",
        FarmInputType.Fungicide => "Fungicida",
        FarmInputType.Fertilizer => "Fertilizante",
        FarmInputType.Seed => "Semilla",
        _ => "Coadyuvante"
    };

    private static string DoseUnitLabel(InputDoseUnit unit) => unit switch
    {
        InputDoseUnit.LitersPerHectare => "l/ha",
        InputDoseUnit.KilogramsPerHectare => "kg/ha",
        InputDoseUnit.CubicCentimetersPerHectare => "cc/ha",
        _ => "sem/m²"
    };

    private static string TotalUnitLabel(InputTotalUnit unit) => unit switch
    {
        InputTotalUnit.Liters => "l",
        InputTotalUnit.Kilograms => "kg",
        _ => "semillas"
    };
}
