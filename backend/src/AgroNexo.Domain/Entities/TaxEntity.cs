using AgroNexo.Domain.Common;
using AgroNexo.Domain.Enums;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Un CUIT del productor (él mismo o una sociedad suya) con sus datos fiscales. Es del productor, no del campo: un mismo
/// CUIT puede explotar varios campos y un campo puede tener varios CUIT (<see cref="FarmTaxEntity"/>). Lo cargan y
/// corrigen el productor dueño o el contador del equipo.
/// </summary>
public class TaxEntity : BaseEntity, IAggregateRoot
{
    public const int LegalNameMaxLength = 150;
    public const int ProvinceMaxLength = 100;

    public Guid ProducerId { get; private set; }

    /// <summary>Los 11 dígitos, sin guiones.</summary>
    public string Cuit { get; private set; } = string.Empty;

    /// <summary>Razón social o nombre y apellido del titular.</summary>
    public string LegalName { get; private set; } = string.Empty;

    public TaxEntityType Type { get; private set; }
    public VatCondition VatCondition { get; private set; }

    /// <summary>Provincia del domicilio fiscal (opcional).</summary>
    public string? Province { get; private set; }

    /// <summary>Si tributa Ingresos Brutos por Convenio Multilateral.</summary>
    public bool HasMultilateralAgreement { get; private set; }

    // Parameterless constructor for EF Core
    protected TaxEntity()
    {
    }

    public TaxEntity(
        Guid producerId,
        string cuit,
        string legalName,
        TaxEntityType type,
        VatCondition vatCondition,
        string? province,
        bool hasMultilateralAgreement)
    {
        if (producerId == Guid.Empty)
            throw new DomainValidationException(nameof(ProducerId), "El ProducerId es obligatorio.");

        Id = Guid.NewGuid();
        ProducerId = producerId;
        Apply(cuit, legalName, type, vatCondition, province, hasMultilateralAgreement);
        CreatedAt = DateTime.UtcNow;
    }

    public void Update(
        string cuit,
        string legalName,
        TaxEntityType type,
        VatCondition vatCondition,
        string? province,
        bool hasMultilateralAgreement)
    {
        Apply(cuit, legalName, type, vatCondition, province, hasMultilateralAgreement);
        MarkUpdated();
    }

    private void Apply(
        string cuit,
        string legalName,
        TaxEntityType type,
        VatCondition vatCondition,
        string? province,
        bool hasMultilateralAgreement)
    {
        if (!CuitRules.IsValid(cuit))
            throw new DomainValidationException(nameof(Cuit), CuitRules.ErrorMessage);

        if (string.IsNullOrWhiteSpace(legalName))
            throw new DomainValidationException(nameof(LegalName), "La razón social es obligatoria.");

        var trimmedName = legalName.Trim();
        if (trimmedName.Length > LegalNameMaxLength)
            throw new DomainValidationException(nameof(LegalName), $"La razón social no puede superar los {LegalNameMaxLength} caracteres.");

        if (!Enum.IsDefined(type))
            throw new DomainValidationException(nameof(Type), "El tipo de persona no es válido.");

        if (!Enum.IsDefined(vatCondition))
            throw new DomainValidationException(nameof(VatCondition), "La condición frente al IVA no es válida.");

        var trimmedProvince = string.IsNullOrWhiteSpace(province) ? null : province.Trim();
        if (trimmedProvince is { Length: > ProvinceMaxLength })
            throw new DomainValidationException(nameof(Province), $"La provincia no puede superar los {ProvinceMaxLength} caracteres.");

        Cuit = CuitRules.Normalize(cuit);
        LegalName = trimmedName;
        Type = type;
        VatCondition = vatCondition;
        Province = trimmedProvince;
        HasMultilateralAgreement = hasMultilateralAgreement;
    }
}
