using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.ValueObjects;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Labor o tarea del campo (siembra, pulverización, visita…), con fecha y estado. La registra el productor dueño o un
/// profesional del equipo; puede ir atada a un lote y a una campaña. Con responsable, fecha planificada o insumos es una
/// orden de trabajo: lleva lo recomendado (insumos y dosis) y, al finalizar, lo que realmente se hizo.
/// </summary>
public class FarmActivity : BaseEntity, IAggregateRoot
{
    public const int TitleMaxLength = 120;
    public const int NotesMaxLength = 500;
    public const int AssigneeNameMaxLength = 120;
    public const int MaxInputs = 20;
    public const decimal HectaresMax = 1_000_000m;

    private readonly List<FarmActivityInput> _inputs = new();
    private readonly List<FarmActivityStatusChange> _statusChanges = new();

    public Guid FarmId { get; private set; }
    public Guid? CampaignId { get; private set; }
    public Guid? LotId { get; private set; }
    public FarmActivityType Type { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string? Notes { get; private set; }
    public DateOnly Date { get; private set; }
    public FarmActivityStatus Status { get; private set; }
    public DateTime? CompletedAt { get; private set; }

    /// <summary>
    /// Hectáreas trabajadas, para labores que llevan varios días (una cosecha en proceso con 40 de 100 ha). Sin dato, una
    /// labor finalizada cuenta el lote entero.
    /// </summary>
    public decimal? HectaresWorked { get; private set; }

    /// <summary>Profesional que la registró; <c>null</c> si la registró el productor dueño.</summary>
    public Guid? AuthorProfessionalId { get; private set; }

    /// <summary>Responsable del equipo (participación en el campo); excluyente con <see cref="AssigneeName"/>.</summary>
    public Guid? AssigneeMemberId { get; private set; }

    /// <summary>Responsable de afuera del equipo (un contratista), escrito a mano.</summary>
    public string? AssigneeName { get; private set; }

    /// <summary>Para cuándo está planificada la orden, o cuándo vence la tarea.</summary>
    public DateOnly? PlannedDate { get; private set; }

    /// <summary>Solo las tareas pueden ser privadas.</summary>
    public FarmActivityVisibility Visibility { get; private set; } = FarmActivityVisibility.General;

    /// <summary>Lo ejecutado, cargado al finalizar: fecha real, hectáreas reales y una nota.</summary>
    public DateOnly? ExecutedOn { get; private set; }
    public decimal? ExecutedHectares { get; private set; }
    public string? ExecutionNote { get; private set; }

    /// <summary>
    /// Producción de una orden de cosecha finalizada: el cultivo del lote cosechado, los kg y la humedad. Las hectáreas son
    /// las ejecutadas (o, sin dato, las planificadas del cultivo) y la fecha, la de ejecución. Se borra si la orden se
    /// reabre o deja de ser una cosecha de ese lote y campaña.
    /// </summary>
    public Guid? HarvestLotCropId { get; private set; }
    public decimal? HarvestedKg { get; private set; }
    public decimal? HarvestMoisturePercent { get; private set; }

    public bool HasHarvestProduction => HarvestedKg.HasValue;

    /// <summary>Insumos recomendados (y lo aplicado de cada uno), en el orden en que se cargaron.</summary>
    public IReadOnlyCollection<FarmActivityInput> Inputs => _inputs.OrderBy(i => i.Position).ToList().AsReadOnly();

    /// <summary>Historial de estados; se carga solo en el detalle.</summary>
    public IReadOnlyCollection<FarmActivityStatusChange> StatusChanges => _statusChanges.AsReadOnly();

    // Parameterless constructor for EF Core
    protected FarmActivity()
    {
    }

    public FarmActivity(
        Guid farmId,
        Guid? campaignId,
        Guid? lotId,
        FarmActivityType type,
        string title,
        string? notes,
        DateOnly date,
        FarmActivityStatus status,
        Guid? authorProfessionalId,
        decimal? hectaresWorked = null)
    {
        if (farmId == Guid.Empty)
            throw new DomainValidationException(nameof(FarmId), "El FarmId es obligatorio.");

        Id = Guid.NewGuid();
        FarmId = farmId;
        AuthorProfessionalId = authorProfessionalId;
        CreatedAt = DateTime.UtcNow;
        ApplyDetails(campaignId, lotId, type, title, notes, date, hectaresWorked);
        ApplyStatus(status);
        _statusChanges.Add(new FarmActivityStatusChange(Id, null, status, StatusActor.Team(authorProfessionalId)));
    }

    public bool IsOpen => Status != FarmActivityStatus.Completed;

    public bool IsTask => Type == FarmActivityType.Task;

    public bool IsPrivate => Visibility == FarmActivityVisibility.Private;

    /// <summary>Es una orden de trabajo: no es una tarea y tiene responsable, fecha planificada o insumos.</summary>
    public bool IsWorkOrder => !IsTask && (AssigneeMemberId.HasValue || AssigneeName != null || PlannedDate.HasValue || _inputs.Count > 0);

    public bool IsAuthoredBy(Guid? professionalId) => AuthorProfessionalId == professionalId;

    public bool IsAssignedTo(Guid? memberId) => memberId.HasValue && AssigneeMemberId == memberId;

    /// <summary>Labores que trabajan la superficie del lote (las recorridas y visitas no).</summary>
    public bool IsFieldLabor => Type is FarmActivityType.Sowing or FarmActivityType.Spraying
        or FarmActivityType.Fertilization or FarmActivityType.Harvest or FarmActivityType.Tillage;

    /// <summary>
    /// Una tarea privada la ven el productor dueño, quien la creó y su responsable; todo lo demás lo ve el equipo entero.
    /// </summary>
    public bool IsVisibleTo(bool isOwner, Guid? professionalId, Guid? memberId) =>
        !IsPrivate || isOwner || (professionalId.HasValue && IsAuthoredBy(professionalId)) || IsAssignedTo(memberId);

    /// <summary>Corrige lo que dice la orden o la tarea (no su estado ni lo ejecutado).</summary>
    public void UpdateDetails(
        Guid? campaignId,
        Guid? lotId,
        FarmActivityType type,
        string title,
        string? notes,
        DateOnly date,
        decimal? hectaresWorked)
    {
        ApplyDetails(campaignId, lotId, type, title, notes, date, hectaresWorked);
        MarkUpdated();
    }

    /// <summary>Responsable: alguien del equipo o un nombre escrito a mano, no los dos.</summary>
    public void Assign(Guid? memberId, string? externalName)
    {
        var name = string.IsNullOrWhiteSpace(externalName) ? null : externalName.Trim();

        if (memberId.HasValue && name != null)
            throw new DomainValidationException(nameof(AssigneeName), "Elegí un responsable del equipo o escribí uno de afuera, no los dos.");

        if (name is { Length: > AssigneeNameMaxLength })
            throw new DomainValidationException(nameof(AssigneeName), $"El responsable no puede superar los {AssigneeNameMaxLength} caracteres.");

        if (memberId == Guid.Empty)
            throw new DomainValidationException(nameof(AssigneeMemberId), "El responsable no es válido.");

        AssigneeMemberId = memberId;
        AssigneeName = name;
        EnsurePrivacyKeepsWithinAuthor();
        MarkUpdated();
    }

    public void Schedule(DateOnly? plannedDate)
    {
        PlannedDate = plannedDate;
        MarkUpdated();
    }

    /// <summary>Solo una tarea puede ser privada.</summary>
    public void SetVisibility(FarmActivityVisibility visibility)
    {
        if (!Enum.IsDefined(visibility))
            throw new DomainValidationException(nameof(Visibility), "La visibilidad no es válida.");

        if (visibility == FarmActivityVisibility.Private && !IsTask)
            throw new DomainValidationException(nameof(Visibility), "Solo una tarea del equipo puede ser privada.");

        Visibility = visibility;
        EnsurePrivacyKeepsWithinAuthor();
        MarkUpdated();
    }

    /// <summary>Reemplaza los insumos recomendados. Una tarea no lleva insumos.</summary>
    public void SetInputs(IReadOnlyList<FarmInputPlan> inputs)
    {
        inputs ??= Array.Empty<FarmInputPlan>();

        if (IsTask && inputs.Count > 0)
            throw new DomainValidationException(nameof(Inputs), "Una tarea del equipo no lleva insumos.");

        if (inputs.Count > MaxInputs)
            throw new DomainValidationException(nameof(Inputs), $"Una orden puede tener hasta {MaxInputs} insumos.");

        _inputs.Clear();
        for (var i = 0; i < inputs.Count; i++)
            _inputs.Add(new FarmActivityInput(Id, i, inputs[i]));

        MarkUpdated();
    }

    /// <summary>Cambia el estado y, si viene, actualiza las hectáreas trabajadas.</summary>
    public void ChangeStatus(FarmActivityStatus status, decimal? hectaresWorked = null, StatusActor? actor = null)
    {
        var from = Status;
        ApplyStatus(status);
        if (hectaresWorked.HasValue)
            HectaresWorked = NormalizeHectares(hectaresWorked, nameof(HectaresWorked));

        if (from != status)
            _statusChanges.Add(new FarmActivityStatusChange(Id, from, status, actor ?? StatusActor.Team(null)));
        MarkUpdated();
    }

    /// <summary>
    /// Finaliza la orden con lo que realmente se hizo: fecha, hectáreas, dosis aplicada de cada insumo y una nota. Las
    /// hectáreas ejecutadas pasan a ser las trabajadas, para que el avance de labores las cuente.
    /// </summary>
    public void RecordExecution(
        DateOnly executedOn,
        decimal? executedHectares,
        string? note,
        IReadOnlyDictionary<Guid, decimal> appliedDoses,
        StatusActor actor)
    {
        if (IsTask)
            throw new DomainValidationException(nameof(ExecutedOn), "Una tarea se finaliza cambiando su estado.");

        appliedDoses ??= new Dictionary<Guid, decimal>();
        if (appliedDoses.Keys.Any(inputId => _inputs.All(i => i.Id != inputId)))
            throw new DomainValidationException(nameof(Inputs), "Uno de los insumos no es de esta orden.");

        foreach (var input in _inputs)
            input.RecordApplied(appliedDoses.TryGetValue(input.Id, out var dose) ? dose : null);

        ExecutedOn = executedOn;
        ExecutedHectares = NormalizeHectares(executedHectares, nameof(ExecutedHectares));
        ExecutionNote = NormalizeText(note, NotesMaxLength, nameof(ExecutionNote), "La nota no puede superar los");
        ChangeStatus(FarmActivityStatus.Completed, ExecutedHectares, actor);
    }

    /// <summary>
    /// Registra la producción de una orden de cosecha finalizada, atada a un lote y una campaña. Quien llama valida que
    /// el cultivo sea de ese lote y esa campaña.
    /// </summary>
    public void RecordHarvestProduction(Guid lotCropId, decimal totalYieldKg, decimal? moisturePercent)
    {
        if (Type != FarmActivityType.Harvest)
            throw new DomainValidationException(nameof(HarvestedKg), "Solo una orden de cosecha lleva producción.");

        if (Status != FarmActivityStatus.Completed)
            throw new DomainValidationException(nameof(HarvestedKg), "La producción se carga al finalizar la cosecha.");

        if (!LotId.HasValue || !CampaignId.HasValue)
            throw new DomainValidationException(nameof(HarvestedKg), "Para cargar la producción, la cosecha tiene que ser de un lote y una campaña.");

        if (lotCropId == Guid.Empty)
            throw new DomainValidationException(nameof(HarvestLotCropId), "Elegí el cultivo que se cosechó.");

        LotCrop.ValidateProduction(totalYieldKg, moisturePercent);

        HarvestLotCropId = lotCropId;
        HarvestedKg = totalYieldKg;
        HarvestMoisturePercent = moisturePercent;
        MarkUpdated();
    }

    public void ClearHarvestProduction()
    {
        HarvestLotCropId = null;
        HarvestedKg = null;
        HarvestMoisturePercent = null;
    }

    /// <summary>Lo que dice la orden o la tarea, con sus hectáreas trabajadas; una tarea no lleva hectáreas ni insumos.</summary>
    private void ApplyDetails(
        Guid? campaignId,
        Guid? lotId,
        FarmActivityType type,
        string title,
        string? notes,
        DateOnly date,
        decimal? hectaresWorked)
    {
        if (!Enum.IsDefined(type))
            throw new DomainValidationException(nameof(Type), "El tipo de actividad no es válido.");

        if (string.IsNullOrWhiteSpace(title))
            throw new DomainValidationException(nameof(Title), "Contá en pocas palabras qué se hizo.");

        var trimmedTitle = title.Trim();
        if (trimmedTitle.Length > TitleMaxLength)
            throw new DomainValidationException(nameof(Title), $"El título no puede superar los {TitleMaxLength} caracteres.");

        if (type != FarmActivityType.Task && Visibility == FarmActivityVisibility.Private)
            throw new DomainValidationException(nameof(Type), "Una tarea privada no puede pasar a ser una labor.");

        // La producción es de una cosecha de ese lote y campaña: si deja de serlo, no cuenta más.
        if (type != FarmActivityType.Harvest || lotId != LotId || campaignId != CampaignId)
            ClearHarvestProduction();

        CampaignId = campaignId;
        LotId = lotId;
        Type = type;
        Title = trimmedTitle;
        Notes = NormalizeText(notes, NotesMaxLength, nameof(Notes), "Las notas no pueden superar los");
        Date = date;
        HectaresWorked = NormalizeHectares(hectaresWorked, nameof(HectaresWorked));
        EnsureTaskShape();
    }

    /// <summary>Una tarea no lleva hectáreas ni insumos.</summary>
    private void EnsureTaskShape()
    {
        if (!IsTask)
            return;

        if (HectaresWorked.HasValue)
            throw new DomainValidationException(nameof(HectaresWorked), "Una tarea del equipo no lleva hectáreas.");

        if (_inputs.Count > 0)
            throw new DomainValidationException(nameof(Inputs), "Una tarea del equipo no lleva insumos.");
    }

    /// <summary>
    /// La tarea privada de un profesional queda entre él y el productor: no se le puede asignar a otro del equipo. El
    /// productor sí puede crear una privada para un profesional.
    /// </summary>
    private void EnsurePrivacyKeepsWithinAuthor()
    {
        if (IsPrivate && AuthorProfessionalId.HasValue && AssigneeName != null)
            throw new DomainValidationException(nameof(AssigneeName), "Una tarea privada no se le asigna a alguien de afuera del equipo.");
    }

    private void ApplyStatus(FarmActivityStatus status)
    {
        if (!Enum.IsDefined(status))
            throw new DomainValidationException(nameof(Status), "El estado no es válido.");

        Status = status;
        CompletedAt = status == FarmActivityStatus.Completed ? CompletedAt ?? DateTime.UtcNow : null;
        if (status != FarmActivityStatus.Completed)
        {
            ExecutedOn = null;
            ExecutedHectares = null;
            ExecutionNote = null;
            ClearHarvestProduction();
            foreach (var input in _inputs)
                input.RecordApplied(null);
        }
    }

    private static decimal? NormalizeHectares(decimal? hectares, string field)
    {
        if (hectares == null)
            return null;

        if (hectares <= 0 || hectares > HectaresMax)
            throw new DomainValidationException(field, "Las hectáreas trabajadas tienen que ser mayores a cero.");

        return hectares;
    }

    private static string? NormalizeText(string? text, int maxLength, string field, string tooLongMessage)
    {
        if (string.IsNullOrWhiteSpace(text))
            return null;

        var trimmed = text.Trim();
        if (trimmed.Length > maxLength)
            throw new DomainValidationException(field, $"{tooLongMessage} {maxLength} caracteres.");

        return trimmed;
    }
}
