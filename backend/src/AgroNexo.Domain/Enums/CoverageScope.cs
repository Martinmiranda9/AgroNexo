namespace AgroNexo.Domain.Enums;

/// <summary>
/// Cómo define el profesional su zona de trabajo.
/// </summary>
public enum CoverageScope
{
    /// <summary>Radio en km alrededor de su ciudad (polígono en <c>CoverageArea</c>). El agrónomo trabaja siempre así.</summary>
    Radius = 0,

    /// <summary>Una o más provincias que atiende a distancia (<c>CoveredProvinces</c>).</summary>
    Provinces = 1,

    /// <summary>Atiende en todo el país.</summary>
    Nationwide = 2
}
