using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class FarmActivityInputConfiguration : IEntityTypeConfiguration<FarmActivityInput>
{
    public void Configure(EntityTypeBuilder<FarmActivityInput> builder)
    {
        builder.ToTable("farm_activity_inputs");

        builder.HasKey(i => i.Id);

        // El id lo asigna el dominio: un insumo nuevo en la colección de la orden se inserta, no se actualiza.
        builder.Property(i => i.Id).ValueGeneratedNever();

        builder.Property(i => i.ActivityId).IsRequired();
        builder.Property(i => i.Position).IsRequired();
        builder.Property(i => i.ProductName).IsRequired().HasMaxLength(FarmActivityInput.ProductNameMaxLength);
        builder.Property(i => i.Type).IsRequired().HasConversion<int>();
        builder.Property(i => i.Dose).IsRequired().HasPrecision(14, 4);
        builder.Property(i => i.DoseUnit).IsRequired().HasConversion<int>();
        builder.Property(i => i.AppliedDose).HasPrecision(14, 4);
        builder.Property(i => i.CreatedAt).IsRequired();
        builder.Property(i => i.UpdatedAt);

        builder.Ignore(i => i.Deviation);
        builder.Ignore(i => i.DeviatesFromRecommended);

        builder.HasIndex(i => i.ActivityId);
    }
}
