namespace AgroNexo.Domain.Enums;

/// <summary>
/// Quién ve una tarea: todo el equipo, o solo quien la creó, su responsable y el productor dueño.
/// </summary>
public enum FarmActivityVisibility
{
    General = 0,
    Private = 1
}
