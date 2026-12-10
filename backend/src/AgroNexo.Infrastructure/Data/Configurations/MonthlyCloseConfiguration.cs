using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class MonthlyCloseConfiguration : IEntityTypeConfiguration<MonthlyClose>
{
    public void Configure(EntityTypeBuilder<MonthlyClose> builder)
    {
        builder.ToTable("monthly_closes");

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.TaxEntityId).IsRequired();
        builder.Property(c => c.Period).IsRequired();
        builder.Property(c => c.Status).IsRequired().HasConversion<int>();
        builder.Property(c => c.ChangedAt).IsRequired();
        builder.Property(c => c.ChangedByProfessionalId).IsRequired();
        builder.Property(c => c.CreatedAt).IsRequired();
        builder.Property(c => c.UpdatedAt);

        builder.Ignore(c => c.Month);
        builder.Ignore(c => c.IsClosed);

        // Un cierre por CUIT y mes.
        builder.HasIndex(c => new { c.TaxEntityId, c.Period }).IsUnique();

        builder.HasOne<TaxEntity>()
            .WithMany()
            .HasForeignKey(c => c.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
