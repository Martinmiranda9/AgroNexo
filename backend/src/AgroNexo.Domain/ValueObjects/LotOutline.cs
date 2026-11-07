using NetTopologySuite.Geometries;

namespace AgroNexo.Domain.ValueObjects;

/// <summary>
/// Lo que se declara de un lote nuevo al dividir otro: nombre, hectáreas y, si se dibujó, su forma en el mapa (solo
/// referencia visual).
/// </summary>
public sealed record LotOutline(string Name, decimal Hectares, Polygon? Boundary);
