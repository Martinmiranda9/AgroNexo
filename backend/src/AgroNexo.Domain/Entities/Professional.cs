using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;
using NetTopologySuite.Geometries;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Professional entity representing agronomists, accountants, investors or other specialists.
/// </summary>
public class Professional : BaseEntity, IAggregateRoot, ITenantScopedEntity, ISoftDeletable
{
    public Guid TenantId { get; private set; }
    public string FirebaseUid { get; private set; } = string.Empty;
    public string FirstName { get; private set; } = string.Empty;
    public string LastName { get; private set; } = string.Empty;
    public string DocumentNumber { get; private set; } = string.Empty;

    /// <summary>Correo del profesional, informado por el frontend (sesión de Google u onboarding). Nullable por registros existentes.</summary>
    public string? Email { get; private set; }
    public ProfessionalRole Role { get; private set; } = ProfessionalRole.Agronomist;
    public string Specialty { get; private set; } = string.Empty;

    /// <summary>WhatsApp en formato internacional (E.164), ej: +5493511234567.</summary>
    public string PhoneNumber { get; private set; } = string.Empty;

    /// <summary>Número de matrícula profesional (solo el número). Opcional según el rol.</summary>
    public string? LicenseNumber { get; private set; }
    public Geometry? CoverageArea { get; private set; }

    /// <summary>Cómo define su zona: radio desde su ciudad, provincias o todo el país.</summary>
    public CoverageScope CoverageScope { get; private set; } = CoverageScope.Radius;

    /// <summary>Provincias que atiende cuando <see cref="CoverageScope"/> es <c>Provinces</c>; vacía en los otros casos.</summary>
    public List<string> CoveredProvinces { get; private set; } = new();

    /// <summary>Lugar desde el que trabaja (centro de su zona de cobertura). Nullable por registros existentes.</summary>
    public string? Country { get; private set; }
    public string? Province { get; private set; }
    public string? City { get; private set; }

    /// <summary>Presentación breve que se muestra en el perfil público.</summary>
    public string? Bio { get; private set; }

    /// <summary>Servicios que ofrece: ids del catálogo de temas del frontend (`NEED_TOPICS`).</summary>
    public List<string> Services { get; private set; } = new();

    /// <summary>Cultivos que atiende.</summary>
    public List<CropType> Crops { get; private set; } = new();

    public int YearsExperience { get; private set; }
    public int MaxCapacity { get; private set; } = 20;
    public bool IsVerified { get; private set; }
    public bool IsActive { get; private set; } = true;

    /// <summary>
    /// Human-readable numeric public identifier shown to the user.
    /// Prefix depends on Role: 12 = Agronomist, 14 = Accountant, 16 = Investor, 18 = Lawyer, 19 = Other.
    /// Assigned by the infrastructure layer on first save.
    /// </summary>
    public long PublicId { get; private set; }

    public const int BioMaxLength = 500;
    public const int MaxServices = 8;
    public const int ServiceIdMaxLength = 50;
    private const int PlaceMaxLength = 100;

    /// <summary>Tope de provincias marcadas: las 24 jurisdicciones de Argentina.</summary>
    public const int MaxCoveredProvinces = 24;

    // Navigation properties
    public Tenant? Tenant { get; private set; }
    public ICollection<Match> Matches { get; private set; } = new List<Match>();
    public ICollection<MatchRecommendation> Recommendations { get; private set; } = new List<MatchRecommendation>();

    // Parameterless constructor for EF Core
    protected Professional()
    {
    }

    public Professional(
        Guid tenantId,
        string firebaseUid,
        string firstName,
        string lastName,
        string documentNumber,
        ProfessionalRole role,
        string specialty,
        int yearsExperience = 0,
        int maxCapacity = 20,
        Geometry? coverageArea = null,
        bool isVerified = false,
        string? phoneNumber = null,
        string? licenseNumber = null,
        string? email = null,
        string? country = null,
        string? province = null,
        string? city = null,
        CoverageScope coverageScope = CoverageScope.Radius,
        IEnumerable<string>? coveredProvinces = null)
    {
        if (tenantId == Guid.Empty)
            throw new DomainValidationException(nameof(TenantId), "El TenantId es obligatorio.");

        if (string.IsNullOrWhiteSpace(firebaseUid))
            throw new DomainValidationException(nameof(FirebaseUid), "El identificador de Firebase es obligatorio.");

        if (string.IsNullOrWhiteSpace(firstName))
            throw new DomainValidationException(nameof(FirstName), "El nombre del profesional es obligatorio.");

        if (string.IsNullOrWhiteSpace(lastName))
            throw new DomainValidationException(nameof(LastName), "El apellido del profesional es obligatorio.");

        if (yearsExperience < 0)
            throw new DomainValidationException(nameof(YearsExperience), "Los años de experiencia no pueden ser negativos.");

        if (maxCapacity <= 0)
            throw new DomainValidationException(nameof(MaxCapacity), "La capacidad máxima debe ser mayor a cero.");

        Id = Guid.NewGuid();
        TenantId = tenantId;
        FirebaseUid = firebaseUid.Trim();
        FirstName = firstName.Trim();
        LastName = lastName.Trim();
        DocumentNumber = documentNumber?.Trim() ?? string.Empty;
        Role = role;
        Specialty = specialty?.Trim() ?? string.Empty;
        YearsExperience = yearsExperience;
        MaxCapacity = maxCapacity;
        CoverageArea = coverageArea;
        IsVerified = isVerified;
        PhoneNumber = ValidatePhone(phoneNumber);
        LicenseNumber = NormalizeLicense(licenseNumber);
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim();
        SetPlace(country, province, city);
        SetScope(coverageScope, coveredProvinces);
        IsActive = true;
        CreatedAt = DateTime.UtcNow;
    }

    /// <summary>Cambia cómo define su zona. Con <c>Provinces</c> exige al menos una provincia.</summary>
    public void UpdateCoverageScope(CoverageScope scope, IEnumerable<string>? provinces)
    {
        SetScope(scope, provinces);
        MarkUpdated();
    }

    private void SetScope(CoverageScope scope, IEnumerable<string>? provinces)
    {
        if (!Enum.IsDefined(scope))
            throw new DomainValidationException(nameof(CoverageScope), "La forma de definir la zona no es válida.");

        if (scope != CoverageScope.Provinces)
        {
            CoverageScope = scope;
            CoveredProvinces = new List<string>();
            return;
        }

        var result = new List<string>();
        foreach (var province in provinces ?? Enumerable.Empty<string>())
        {
            var name = NormalizePlace(province, nameof(CoveredProvinces), "La provincia");
            if (name != null && !result.Contains(name, StringComparer.OrdinalIgnoreCase))
                result.Add(name);
        }

        if (result.Count == 0)
            throw new DomainValidationException(nameof(CoveredProvinces), "Elegí al menos una provincia.");
        if (result.Count > MaxCoveredProvinces)
            throw new DomainValidationException(nameof(CoveredProvinces), $"Se pueden elegir hasta {MaxCoveredProvinces} provincias.");

        CoverageScope = scope;
        CoveredProvinces = result;
    }

    /// <summary>Cambia el lugar desde el que trabaja. Un valor vacío lo borra.</summary>
    public void UpdateLocation(string? country, string? province, string? city)
    {
        SetPlace(country, province, city);
        MarkUpdated();
    }

    /// <summary>
    /// Datos del perfil público. Null conserva el valor actual; una lista vacía o un texto vacío lo borran.
    /// </summary>
    public void UpdatePublicProfile(string? bio, IEnumerable<string>? services, IEnumerable<CropType>? crops)
    {
        if (bio != null)
        {
            var value = bio.Trim();
            if (value.Length > BioMaxLength)
                throw new DomainValidationException(nameof(Bio), $"La presentación no puede superar los {BioMaxLength} caracteres.");
            Bio = value.Length == 0 ? null : value;
        }

        if (services != null)
            Services = NormalizeServices(services);

        if (crops != null)
            Crops = NormalizeCrops(crops);

        MarkUpdated();
    }

    private void SetPlace(string? country, string? province, string? city)
    {
        Country = NormalizePlace(country, nameof(Country), "El país");
        Province = NormalizePlace(province, nameof(Province), "La provincia");
        City = NormalizePlace(city, nameof(City), "La ciudad");
    }

    private static string? NormalizePlace(string? value, string field, string label)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        var trimmed = value.Trim();
        if (trimmed.Length > PlaceMaxLength)
            throw new DomainValidationException(field, $"{label} no puede superar los {PlaceMaxLength} caracteres.");
        return trimmed;
    }

    private static List<string> NormalizeServices(IEnumerable<string> services)
    {
        var result = new List<string>();
        foreach (var service in services)
        {
            var id = service?.Trim().ToLowerInvariant() ?? string.Empty;
            if (id.Length == 0 || id.Length > ServiceIdMaxLength || !id.All(c => char.IsAsciiLetterLower(c) || char.IsAsciiDigit(c) || c == '-'))
                throw new DomainValidationException(nameof(Services), "El servicio no es válido.");

            if (!result.Contains(id))
                result.Add(id);
        }

        if (result.Count > MaxServices)
            throw new DomainValidationException(nameof(Services), $"Se pueden elegir hasta {MaxServices} servicios.");
        return result;
    }

    private static List<CropType> NormalizeCrops(IEnumerable<CropType> crops)
    {
        var result = new List<CropType>();
        foreach (var crop in crops)
        {
            if (!Enum.IsDefined(crop))
                throw new DomainValidationException(nameof(Crops), "El cultivo no es válido.");

            if (!result.Contains(crop))
                result.Add(crop);
        }

        return result;
    }

    public void UpdateProfile(
        string firstName,
        string lastName,
        string documentNumber,
        ProfessionalRole role,
        string specialty,
        int yearsExperience,
        int maxCapacity,
        Geometry? coverageArea = null,
        string? phoneNumber = null,
        string? licenseNumber = null,
        string? email = null)
    {
        if (string.IsNullOrWhiteSpace(firstName))
            throw new DomainValidationException(nameof(FirstName), "El nombre del profesional no puede estar vacío.");

        if (string.IsNullOrWhiteSpace(lastName))
            throw new DomainValidationException(nameof(LastName), "El apellido del profesional no puede estar vacío.");

        if (yearsExperience < 0)
            throw new DomainValidationException(nameof(YearsExperience), "Los años de experiencia no pueden ser negativos.");

        if (maxCapacity <= 0)
            throw new DomainValidationException(nameof(MaxCapacity), "La capacidad máxima debe ser mayor a cero.");

        FirstName = firstName.Trim();
        LastName = lastName.Trim();
        DocumentNumber = documentNumber?.Trim() ?? string.Empty;
        Role = role;
        Specialty = specialty?.Trim() ?? string.Empty;
        YearsExperience = yearsExperience;
        MaxCapacity = maxCapacity;
        if (coverageArea != null)
        {
            CoverageArea = coverageArea;
        }

        PhoneNumber = ValidatePhone(phoneNumber);
        LicenseNumber = NormalizeLicense(licenseNumber);
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim();
        MarkUpdated();
    }

    /// <summary>
    /// Null conserva el valor actual (registros legacy sin teléfono); un valor informado debe respetar el formato E.164.
    /// La obligatoriedad se exige en la capa Application.
    /// </summary>
    private string ValidatePhone(string? phoneNumber)
    {
        if (phoneNumber == null)
            return PhoneNumber;

        if (!PhoneNumberRules.IsValid(phoneNumber))
            throw new DomainValidationException(nameof(PhoneNumber), PhoneNumberRules.ErrorMessage);
        return phoneNumber.Trim();
    }

    private static string? NormalizeLicense(string? licenseNumber)
    {
        if (string.IsNullOrWhiteSpace(licenseNumber))
            return null;

        var value = licenseNumber.Trim();
        if (value.Length > 50)
            throw new DomainValidationException(nameof(LicenseNumber), "La matrícula no puede superar los 50 caracteres.");
        return value;
    }

    public void SetCoverageArea(Geometry coverageArea)
    {
        CoverageArea = coverageArea ?? throw new ArgumentNullException(nameof(coverageArea));
        MarkUpdated();
    }

    public void Verify()
    {
        IsVerified = true;
        MarkUpdated();
    }

    public void Unverify()
    {
        IsVerified = false;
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
}
