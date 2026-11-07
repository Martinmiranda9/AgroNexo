using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Un paso en el historial de estados de una orden: de qué estado a cuál, cuándo y quién (el productor, un profesional o
/// el contratista desde el link). Se crea desde <see cref="FarmActivity"/>.
/// </summary>
public class FarmActivityStatusChange : BaseEntity
{
    public Guid ActivityId { get; private set; }

    /// <summary>Estado anterior; <c>null</c> en el alta.</summary>
    public FarmActivityStatus? FromStatus { get; private set; }

    public FarmActivityStatus ToStatus { get; private set; }

    /// <summary>Profesional que lo cambió; <c>null</c> si fue el productor dueño o el link.</summary>
    public Guid? ChangedByProfessionalId { get; private set; }

    public bool ViaShareLink { get; private set; }

    // Parameterless constructor for EF Core
    protected FarmActivityStatusChange()
    {
    }

    internal FarmActivityStatusChange(Guid activityId, FarmActivityStatus? from, FarmActivityStatus to, StatusActor actor)
    {
        Id = Guid.NewGuid();
        ActivityId = activityId;
        FromStatus = from;
        ToStatus = to;
        ChangedByProfessionalId = actor.ViaShareLink ? null : actor.ProfessionalId;
        ViaShareLink = actor.ViaShareLink;
        CreatedAt = DateTime.UtcNow;
    }
}
