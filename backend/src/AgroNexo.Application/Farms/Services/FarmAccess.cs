using AgroNexo.Domain.Entities;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Interfaces;

namespace AgroNexo.Application.Farms.Services;

/// <summary>
/// Quién mira un campo y con qué permiso: el productor dueño o un profesional con participación activa en el equipo.
/// </summary>
public sealed class FarmAccess
{
    public FarmAccess(Farm farm, Producer? owner, Professional? professional, FarmMember? membership)
    {
        Farm = farm;
        Owner = owner;
        Professional = professional;
        Membership = membership;
    }

    public Farm Farm { get; }

    /// <summary>El productor que mira, cuando es el dueño del campo.</summary>
    public Producer? Owner { get; }

    /// <summary>El profesional que mira, cuando es parte del equipo.</summary>
    public Professional? Professional { get; }

    public FarmMember? Membership { get; }

    public bool IsOwner => Owner != null;

    /// <summary>Crea lotes y dibuja o corrige su forma: el productor dueño o el ingeniero agrónomo del equipo.</summary>
    public bool CanEditLots => IsOwnerOrAgronomist;

    /// <summary>
    /// Carga y corrige el plan de la campaña: el productor dueño o el ingeniero agrónomo del equipo. Cambiar el cultivo
    /// de un lote ya sembrado sigue siendo solo del productor.
    /// </summary>
    public bool CanEditCampaignPlan => IsOwnerOrAgronomist;

    /// <summary>
    /// Crea órdenes agronómicas (con responsable, fecha planificada o insumos): el productor dueño o el ingeniero
    /// agrónomo del equipo. Las tareas del equipo y los registros sueltos los crea cualquiera.
    /// </summary>
    public bool CanCreateWorkOrders => IsOwnerOrAgronomist;

    /// <summary>
    /// Ve y carga los datos fiscales del campo (CUIT, estado, vencimientos): el productor dueño o el contador del equipo.
    /// El resto del equipo no los ve.
    /// </summary>
    public bool CanManageTaxData => IsOwner || IsAccountant;

    /// <summary>Quien mira es el contador del equipo: revisa documentos y cierra el mes.</summary>
    public bool IsAccountant => Professional?.Role == ProfessionalRole.Accountant;

    /// <summary>
    /// Carga o corrige a mano la cosecha de un lote: el productor dueño o el ingeniero agrónomo del equipo. La producción
    /// de una orden de cosecha la carga quien la finaliza.
    /// </summary>
    public bool CanRecordHarvest => IsOwnerOrAgronomist;

    private bool IsOwnerOrAgronomist =>IsOwner || Professional?.Role == ProfessionalRole.Agronomist;

    /// <summary>Quién mira, para filtrar las tareas privadas ajenas.</summary>
    public ActivityViewer Viewer => new(IsOwner, Professional?.Id, Membership?.Id);

    /// <summary>La corrige o la borra: el productor dueño o quien la registró.</summary>
    public bool CanEdit(FarmActivity activity) => IsOwner || activity.IsAuthoredBy(Professional?.Id);

    /// <summary>Le cambia el estado: el productor dueño, quien la registró o su responsable del equipo.</summary>
    public bool CanChangeStatus(FarmActivity activity) => CanEdit(activity) || activity.IsAssignedTo(Membership?.Id);

    public bool CanSee(FarmActivity activity) => activity.IsVisibleTo(IsOwner, Professional?.Id, Membership?.Id);
}
