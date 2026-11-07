namespace AgroNexo.Domain.Enums;

/// <summary>
/// Estado de una actividad u orden del campo: Pendiente, Inicio, En proceso o Finalizado. Pendiente va en -1 para no
/// renumerar los estados que ya estaban guardados.
/// </summary>
public enum FarmActivityStatus
{
    /// <summary>Orden o tarea planificada que todavía no empezó.</summary>
    Planned = -1,
    Started = 0,
    InProgress = 1,
    Completed = 2
}
