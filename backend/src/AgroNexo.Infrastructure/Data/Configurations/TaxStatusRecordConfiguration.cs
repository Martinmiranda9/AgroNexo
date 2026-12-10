using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class TaxStatusRecordConfiguration : IEntityTypeConfiguration<TaxStatusRecord>
{
    public void Configure(EntityTypeBuilder<TaxStatusRecord> builder)
    {
        builder.ToTable("tax_status_records");

        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).ValueGeneratedNever();

        builder.Property(r => r.TaxEntityId).IsRequired();
        builder.Property(r => r.SisaStatus).IsRequired().HasConversion<int>();
        builder.Property(r => r.RenspaStatus).IsRequired().HasConversion<int>();
        builder.Property(r => r.ElectronicAddressChecked).IsRequired();
        builder.Property(r => r.CheckedOn).IsRequired();
        builder.Property(r => r.RecordedByProfessionalId);
        builder.Property(r => r.CreatedAt).IsRequired();
        builder.Property(r => r.UpdatedAt);

        // El historial de un CUIT se lee siempre ordenado por fecha de consulta.
        builder.HasIndex(r => new { r.TaxEntityId, r.CheckedOn });

        builder.HasOne<TaxEntity>()
            .WithMany()
            .HasForeignKey(r => r.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
