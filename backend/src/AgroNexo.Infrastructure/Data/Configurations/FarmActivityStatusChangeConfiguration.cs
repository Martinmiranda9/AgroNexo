using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class FarmActivityStatusChangeConfiguration : IEntityTypeConfiguration<FarmActivityStatusChange>
{
    public void Configure(EntityTypeBuilder<FarmActivityStatusChange> builder)
    {
        builder.ToTable("farm_activity_status_changes");

        builder.HasKey(c => c.Id);

        // El id lo asigna el dominio: un cambio nuevo en el historial de la orden se inserta, no se actualiza.
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.ActivityId).IsRequired();
        builder.Property(c => c.FromStatus).HasConversion<int?>();
        builder.Property(c => c.ToStatus).IsRequired().HasConversion<int>();
        builder.Property(c => c.ChangedByProfessionalId);
        builder.Property(c => c.ViaShareLink).IsRequired();
        builder.Property(c => c.CreatedAt).IsRequired();
        builder.Property(c => c.UpdatedAt);

        builder.HasIndex(c => new { c.ActivityId, c.CreatedAt });
    }
}
