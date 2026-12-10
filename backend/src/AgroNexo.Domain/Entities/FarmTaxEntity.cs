using AgroNexo.Domain.Common;
using AgroNexo.Domain.Exceptions;

namespace AgroNexo.Domain.Entities;

/// <summary>
/// Un CUIT que explota el campo, con su porcentaje de participación. La suma de los porcentajes de un campo no pasa
/// de 100 %.
/// </summary>
public class FarmTaxEntity : BaseEntity
{
    public const decimal MaxTotalSharePercent = 100m;

    public Guid FarmId { get; private set; }
    public Guid TaxEntityId { get; private set; }

    /// <summary>Participación del CUIT en el campo, mayor a 0 y hasta 100.</summary>
    public decimal SharePercent { get; private set; }

    public TaxEntity? TaxEntity { get; private set; }

    // Parameterless constructor for EF Core
    protected FarmTaxEntity()
    {
    }

    public FarmTaxEntity(Guid farmId, TaxEntity taxEntity, decimal sharePercent)
    {
        if (farmId == Guid.Empty)
            throw new DomainValidationException(nameof(FarmId), "El FarmId es obligatorio.");

        ArgumentNullException.ThrowIfNull(taxEntity);

        Id = Guid.NewGuid();
        FarmId = farmId;
        TaxEntityId = taxEntity.Id;
        TaxEntity = taxEntity;
        ApplyShare(sharePercent);
        CreatedAt = DateTime.UtcNow;
    }

    public void ChangeShare(decimal sharePercent)
    {
        ApplyShare(sharePercent);
        MarkUpdated();
    }

    /// <summary>
    /// Valida que la suma de las participaciones del campo no pase de 100 %. Recibe todos los porcentajes que quedarían
    /// (los vínculos existentes y el nuevo o el corregido).
    /// </summary>
    public static void EnsureTotalShare(IEnumerable<decimal> sharePercents)
    {
        var total = sharePercents.Sum();
        if (total > MaxTotalSharePercent)
            throw new DomainValidationException(
                nameof(SharePercent),
                $"La participación de los CUIT del campo suma {total:0.##} %; no puede pasar de 100 %.");
    }

    private void ApplyShare(decimal sharePercent)
    {
        if (sharePercent <= 0 || sharePercent > MaxTotalSharePercent)
            throw new DomainValidationException(nameof(SharePercent), "La participación tiene que ser mayor a 0 y hasta 100 %.");

        SharePercent = decimal.Round(sharePercent, 2);
    }
}
