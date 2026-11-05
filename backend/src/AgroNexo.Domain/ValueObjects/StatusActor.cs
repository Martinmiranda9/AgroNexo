namespace AgroNexo.Domain.ValueObjects;

/// <summary>
/// Quién cambió el estado de una orden: alguien del equipo (el profesional, o <c>null</c> si fue el productor dueño) o
/// el contratista desde el link compartido.
/// </summary>
public sealed record StatusActor(Guid? ProfessionalId, bool ViaShareLink)
{
    public static StatusActor Team(Guid? professionalId) => new(professionalId, false);

    public static StatusActor ShareLink() => new(null, true);
}
