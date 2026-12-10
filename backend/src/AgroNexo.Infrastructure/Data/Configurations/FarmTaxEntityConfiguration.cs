using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class FarmTaxEntityConfiguration : IEntityTypeConfiguration<FarmTaxEntity>
{
    public void Configure(EntityTypeBuilder<FarmTaxEntity> builder)
    {
        builder.ToTable("farm_tax_entities");

        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).ValueGeneratedNever();

        builder.Property(l => l.FarmId).IsRequired();
        builder.Property(l => l.TaxEntityId).IsRequired();
        builder.Property(l => l.SharePercent).IsRequired().HasPrecision(5, 2);
        builder.Property(l => l.CreatedAt).IsRequired();
        builder.Property(l => l.UpdatedAt);

        // Un CUIT aparece una sola vez en cada campo.
        builder.HasIndex(l => new { l.FarmId, l.TaxEntityId }).IsUnique();
        builder.HasIndex(l => l.TaxEntityId);

        builder.HasOne<Farm>()
            .WithMany()
            .HasForeignKey(l => l.FarmId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(l => l.TaxEntity)
            .WithMany()
            .HasForeignKey(l => l.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
