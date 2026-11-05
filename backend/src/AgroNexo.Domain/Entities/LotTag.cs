using AgroNexo.Domain.Common;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Etiqueta libre de los lotes de un campo (por ejemplo "Alquilado" o "Ambiente bajo"), para agruparlos y filtrarlos.
/// La crea, renombra y borra el productor dueño; el agrónomo del equipo la asigna a los lotes.
/// </summary>
public class LotTag : BaseEntity, IAggregateRoot
{
    public const int NameMaxLength = 50;

    public Guid FarmId { get; private set; }
    public string Name { get; private set; } = string.Empty;

    // Parameterless constructor for EF Core
    protected LotTag()
    {
    }

    public LotTag(Guid farmId, string name)
    {
        if (farmId == Guid.Empty)
            throw new DomainValidationException(nameof(FarmId), "El FarmId es obligatorio.");

        Id = Guid.NewGuid();
        FarmId = farmId;
        ApplyName(name);
        CreatedAt = DateTime.UtcNow;
    }

    public void Rename(string name)
    {
        ApplyName(name);
        MarkUpdated();
    }

    private void ApplyName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainValidationException(nameof(Name), "El nombre de la etiqueta es obligatorio.");

        var trimmed = name.Trim();
        if (trimmed.Length > NameMaxLength)
            throw new DomainValidationException(nameof(Name), $"El nombre de la etiqueta no puede superar los {NameMaxLength} caracteres.");

        Name = trimmed;
    }
}
