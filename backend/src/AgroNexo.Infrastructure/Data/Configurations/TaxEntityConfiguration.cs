using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class TaxEntityConfiguration : IEntityTypeConfiguration<TaxEntity>
{
    public void Configure(EntityTypeBuilder<TaxEntity> builder)
    {
        builder.ToTable("tax_entities");

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedNever();

        builder.Property(t => t.ProducerId).IsRequired();
        builder.Property(t => t.Cuit).IsRequired().HasMaxLength(CuitRules.Length);
        builder.Property(t => t.LegalName).IsRequired().HasMaxLength(TaxEntity.LegalNameMaxLength);
        builder.Property(t => t.Type).IsRequired().HasConversion<int>();
        builder.Property(t => t.VatCondition).IsRequired().HasConversion<int>();
        builder.Property(t => t.Province).HasMaxLength(TaxEntity.ProvinceMaxLength);
        builder.Property(t => t.HasMultilateralAgreement).IsRequired();
        builder.Property(t => t.CreatedAt).IsRequired();
        builder.Property(t => t.UpdatedAt);

        // Un CUIT se carga una sola vez por productor.
        builder.HasIndex(t => new { t.ProducerId, t.Cuit }).IsUnique();

        builder.HasOne<Producer>()
            .WithMany()
            .HasForeignKey(t => t.ProducerId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
