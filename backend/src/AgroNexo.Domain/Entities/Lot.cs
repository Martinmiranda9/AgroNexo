using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using AgroNexo.Domain.ValueObjects;
using NetTopologySuite.Geometries;
using NetTopologySuite.Operation.Buffer;
using NetTopologySuite.Operation.Union;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Parte de un campo que se trabaja por separado (por ejemplo "Lote 3 · 20 ha"). En cada campaña tiene sus cultivos.
/// Las hectáreas son siempre las que declara quien lo carga; la forma dibujada en el mapa es opcional y solo lo ubica.
/// Lo crean y corrigen el productor dueño o el ingeniero agrónomo del equipo; los cultivos y la baja son solo del
/// productor. El productor también los divide y unifica: los originales quedan inactivos con su historial y los nuevos
/// arrancan limpios.
/// </summary>
public class Lot : BaseEntity, IAggregateRoot, ISoftDeletable
{
    public const int NameMaxLength = 100;
    public const decimal HectaresMax = 1_000_000m;
    public const int BoundarySrid = 4326;
    public const int SplitPartsCount = 2;
    public const int MergeMinLots = 2;

    /// <summary>
    /// Separación que se tolera entre bordes vecinos dibujados a mano al unificar (en grados, unos 5 m): se cierra para
    /// que el lote unificado quede con una sola forma.
    /// </summary>
    public const double MergeGapToleranceDegrees = 0.00005;

    private readonly List<LotCrop> _crops = new();
    private readonly List<LotTag> _tags = new();

    public Guid FarmId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public decimal Hectares { get; private set; }
    public bool IsActive { get; private set; } = true;

    /// <summary>Forma del lote dibujada en el mapa (SRID 4326), solo para ubicarlo; <c>null</c> si no se dibujó.</summary>
    public Polygon? Boundary { get; private set; }

    /// <summary>Profesional que creó el lote; <c>null</c> si lo creó el productor.</summary>
    public Guid? CreatedByProfessionalId { get; private set; }

    /// <summary>Profesional que dibujó o corrigió la forma por última vez; <c>null</c> si fue el productor.</summary>
    public Guid? BoundaryEditedByProfessionalId { get; private set; }

    /// <summary>Cuándo se dibujó o corrigió la forma por última vez; <c>null</c> si el lote no tiene forma.</summary>
    public DateTime? BoundaryEditedAt { get; private set; }

    /// <summary>Lote que se dividió para crear este; <c>null</c> si no salió de una división.</summary>
    public Guid? ParentLotId { get; private set; }

    /// <summary>Lote nuevo en el que se unificó este (que quedó inactivo); <c>null</c> si no se unificó.</summary>
    public Guid? MergedIntoLotId { get; private set; }

    public IReadOnlyCollection<LotCrop> Crops => _crops.AsReadOnly();

    public IReadOnlyCollection<LotTag> Tags => _tags.AsReadOnly();

    // Parameterless constructor for EF Core
    protected Lot()
    {
    }

    /// <summary>Lote con sus hectáreas declaradas y, si se dibujó, su ubicación en el mapa.</summary>
    public Lot(Guid farmId, string name, decimal hectares, Polygon? boundary = null, Guid? createdByProfessionalId = null)
    {
        if (farmId == Guid.Empty)
            throw new DomainValidationException(nameof(FarmId), "El FarmId es obligatorio.");

        Id = Guid.NewGuid();
        FarmId = farmId;
        ApplyName(name);
        ApplyHectares(hectares);
        CreatedByProfessionalId = createdByProfessionalId;
        IsActive = true;
        CreatedAt = DateTime.UtcNow;

        if (boundary != null)
            ApplyBoundary(boundary, createdByProfessionalId);
    }

    /// <summary>
    /// Corrige nombre, hectáreas y ubicación. Sin forma, el lote queda sin dibujo; si la forma cambió, se registra quién
    /// la corrigió.
    /// </summary>
    public void Update(string name, decimal hectares, Polygon? boundary = null, Guid? editedByProfessionalId = null)
    {
        ApplyName(name);
        ApplyHectares(hectares);

        if (boundary == null)
        {
            Boundary = null;
            BoundaryEditedByProfessionalId = null;
            BoundaryEditedAt = null;
        }
        else if (Boundary == null || !Boundary.EqualsExact(boundary))
        {
            ApplyBoundary(boundary, editedByProfessionalId);
        }

        MarkUpdated();
    }

    /// <summary>
    /// Siembra un cultivo en el lote para una campaña, sin plan: va de primera o, si ya hay uno, de segunda, y no repite
    /// un cultivo ya cargado. Quien llama persiste el cultivo devuelto.
    /// </summary>
    public LotCrop AddCrop(Guid campaignId, CropType crop, DateOnly? sowingDate, DateOnly? expectedHarvestDate)
    {
        if (CropsIn(campaignId).Any(c => c.Crop == crop))
            throw new DuplicateFarmRecordException("Ese cultivo ya está cargado en este lote para la campaña.");

        var sequence = Enum.GetValues<CropSequence>().Cast<CropSequence?>()
            .FirstOrDefault(s => !CropsIn(campaignId).Any(c => c.Sequence == s))
            ?? throw new DuplicateFarmRecordException("El lote ya tiene un cultivo de primera y uno de segunda en esta campaña.");

        var plan = new CropPlan(crop, sequence, null, null, null, null, null, expectedHarvestDate);
        var lotCrop = new LotCrop(Id, campaignId, plan, Hectares, sowingDate);
        _crops.Add(lotCrop);
        MarkUpdated();
        return lotCrop;
    }

    /// <summary>
    /// Planifica un cultivo en el lote para una campaña, de primera o de segunda (uno de cada como mucho). Quien llama
    /// persiste el cultivo devuelto.
    /// </summary>
    public LotCrop PlanCrop(Guid campaignId, CropPlan plan)
    {
        ArgumentNullException.ThrowIfNull(plan);
        EnsureActive();
        EnsureSequenceFree(campaignId, plan.Sequence, null);

        var lotCrop = new LotCrop(Id, campaignId, plan, Hectares);
        _crops.Add(lotCrop);
        MarkUpdated();
        return lotCrop;
    }

    /// <summary>Reemplaza el plan de un cultivo del lote; si cambia de primera a segunda, ese lugar tiene que estar libre.</summary>
    public LotCrop UpdateCropPlan(Guid lotCropId, CropPlan plan)
    {
        ArgumentNullException.ThrowIfNull(plan);

        var lotCrop = GetCrop(lotCropId);

        EnsureSequenceFree(lotCrop.CampaignId, plan.Sequence, lotCrop.Id);
        lotCrop.UpdatePlan(plan, Hectares);
        MarkUpdated();
        return lotCrop;
    }

    /// <summary>Carga o corrige a mano la cosecha de un cultivo del lote.</summary>
    public LotCrop RecordCropHarvest(Guid lotCropId, HarvestRecord harvest)
    {
        var lotCrop = GetCrop(lotCropId);
        lotCrop.RecordHarvest(harvest);
        MarkUpdated();
        return lotCrop;
    }

    /// <summary>Borra la cosecha cargada a mano de un cultivo del lote.</summary>
    public LotCrop ClearCropHarvest(Guid lotCropId)
    {
        var lotCrop = GetCrop(lotCropId);
        lotCrop.ClearHarvest();
        MarkUpdated();
        return lotCrop;
    }

    /// <summary>Saca un cultivo del lote. Quien llama borra el cultivo devuelto.</summary>
    public LotCrop RemoveCrop(Guid lotCropId)
    {
        var lotCrop = GetCrop(lotCropId);

        _crops.Remove(lotCrop);
        MarkUpdated();
        return lotCrop;
    }

    public IEnumerable<LotCrop> CropsIn(Guid campaignId) => _crops.Where(c => c.CampaignId == campaignId);

    /// <summary>
    /// Divide el lote en dos lotes nuevos que arrancan limpios (sin cultivos ni etiquetas) y lo nombran como origen. El
    /// lote queda inactivo con sus cultivos y actividades. Quien llama persiste los lotes devueltos.
    /// </summary>
    public IReadOnlyList<Lot> Split(IReadOnlyList<LotOutline> parts)
    {
        ArgumentNullException.ThrowIfNull(parts);
        EnsureActive();

        if (parts.Count != SplitPartsCount)
            throw new DomainValidationException(nameof(parts), $"Un lote se divide en {SplitPartsCount} lotes nuevos.");

        EnsureDistinctNames(parts.Select(p => p.Name));

        var created = parts
            .Select(p => new Lot(FarmId, p.Name, p.Hectares, p.Boundary) { ParentLotId = Id })
            .ToList();

        Deactivate();
        return created;
    }

    /// <summary>
    /// Unifica dos o más lotes del campo en uno nuevo, con las hectáreas que se declaran. Si todos están dibujados tienen
    /// que tocarse y el nuevo queda con el borde de afuera de la unión; si alguno no tiene dibujo, el nuevo queda sin
    /// dibujo. Los originales quedan inactivos con su historial y apuntan al nuevo. Quien llama persiste el lote devuelto.
    /// </summary>
    public static Lot Merge(IReadOnlyList<Lot> lots, string name, decimal hectares)
    {
        ArgumentNullException.ThrowIfNull(lots);

        if (lots.Count < MergeMinLots || lots.Select(l => l.Id).Distinct().Count() != lots.Count)
            throw new DomainValidationException(nameof(lots), $"Elegí al menos {MergeMinLots} lotes distintos para unificar.");

        var farmId = lots[0].FarmId;
        if (lots.Any(l => l.FarmId != farmId))
            throw new DomainValidationException(nameof(lots), "Solo se unifican lotes del mismo campo.");

        foreach (var lot in lots)
            lot.EnsureActive();

        var merged = new Lot(farmId, name, hectares, MergedBoundary(lots));

        foreach (var lot in lots)
        {
            lot.MergedIntoLotId = merged.Id;
            lot.Deactivate();
        }

        return merged;
    }

    /// <summary>Reemplaza las etiquetas del lote; tienen que ser del mismo campo.</summary>
    public void SetTags(IReadOnlyCollection<LotTag> tags)
    {
        ArgumentNullException.ThrowIfNull(tags);

        if (tags.Any(t => t.FarmId != FarmId))
            throw new DomainValidationException(nameof(Tags), "Las etiquetas tienen que ser del mismo campo que el lote.");

        _tags.Clear();
        _tags.AddRange(tags.DistinctBy(t => t.Id));
        MarkUpdated();
    }

    public void Deactivate()
    {
        IsActive = false;
        MarkUpdated();
    }

    public void Activate()
    {
        IsActive = true;
        MarkUpdated();
    }

    private LotCrop GetCrop(Guid lotCropId) =>
        _crops.FirstOrDefault(c => c.Id == lotCropId)
            ?? throw new EntityNotFoundException("Cultivo del lote", lotCropId);

    private void EnsureActive()
    {
        if (!IsActive)
            throw new DomainValidationException(nameof(IsActive), $"El lote {Name} ya no está activo.");
    }

    private void EnsureSequenceFree(Guid campaignId, CropSequence sequence, Guid? exceptLotCropId)
    {
        if (CropsIn(campaignId).Any(c => c.Sequence == sequence && c.Id != exceptLotCropId))
        {
            var label = sequence == CropSequence.First ? "primera" : "segunda";
            throw new DuplicateFarmRecordException($"El lote {Name} ya tiene un cultivo de {label} en esta campaña.");
        }
    }

    private static void EnsureDistinctNames(IEnumerable<string> names)
    {
        var repeated = names
            .Where(n => !string.IsNullOrWhiteSpace(n))
            .GroupBy(n => n.Trim(), StringComparer.OrdinalIgnoreCase)
            .FirstOrDefault(g => g.Count() > 1);

        if (repeated != null)
            throw new DuplicateFarmRecordException($"Hay dos lotes llamados {repeated.Key}.");
    }

    /// <summary>
    /// La forma del lote unificado: la unión de las formas, con los huecos chicos entre bordes vecinos cerrados y solo el
    /// borde de afuera. <c>null</c> si algún lote no está dibujado.
    /// </summary>
    private static Polygon? MergedBoundary(IReadOnlyList<Lot> lots)
    {
        if (lots.Any(l => l.Boundary == null))
            return null;

        var union = UnaryUnionOp.Union(lots.Select(l => (Geometry)l.Boundary!).ToList());
        if (union is not Polygon polygon)
        {
            var mitre = new BufferParameters { JoinStyle = JoinStyle.Mitre, MitreLimit = 10 };
            union = union.Buffer(MergeGapToleranceDegrees, mitre).Buffer(-MergeGapToleranceDegrees, mitre);
            polygon = union as Polygon
                ?? throw new DomainValidationException(nameof(Boundary), "Los lotes dibujados tienen que tocarse para unificarlos.");
        }

        var outline = polygon.Factory.CreatePolygon(polygon.Shell);
        outline.SRID = BoundarySrid;
        return outline;
    }

    private void ApplyName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainValidationException(nameof(Name), "El nombre del lote es obligatorio.");

        var trimmed = name.Trim();
        if (trimmed.Length > NameMaxLength)
            throw new DomainValidationException(nameof(Name), $"El nombre del lote no puede superar los {NameMaxLength} caracteres.");

        Name = trimmed;
    }

    private void ApplyHectares(decimal hectares)
    {
        if (hectares <= 0 || hectares > HectaresMax)
            throw new DomainValidationException(nameof(Hectares), "Las hectáreas del lote tienen que ser mayores a cero.");

        Hectares = hectares;
    }

    private void ApplyBoundary(Polygon boundary, Guid? editedByProfessionalId)
    {
        ArgumentNullException.ThrowIfNull(boundary);

        if (boundary.SRID != BoundarySrid)
            throw new DomainValidationException(nameof(Boundary), $"La forma del lote tiene que estar en coordenadas geográficas (SRID {BoundarySrid}).");

        if (!boundary.IsValid)
            throw new DomainValidationException(nameof(Boundary), "El borde del lote se cruza consigo mismo. Revisá el orden de las esquinas.");

        Boundary = boundary;
        BoundaryEditedByProfessionalId = editedByProfessionalId;
        BoundaryEditedAt = DateTime.UtcNow;
    }
}
