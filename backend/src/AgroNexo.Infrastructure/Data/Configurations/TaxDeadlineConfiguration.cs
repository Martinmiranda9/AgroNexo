using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class TaxDeadlineConfiguration : IEntityTypeConfiguration<TaxDeadline>
{
    public void Configure(EntityTypeBuilder<TaxDeadline> builder)
    {
        builder.ToTable("tax_deadlines");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();

        builder.Property(d => d.TemplateId).IsRequired();
        builder.Property(d => d.TaxEntityId).IsRequired();
        builder.Property(d => d.Kind).IsRequired().HasConversion<int>();
        builder.Property(d => d.Title).HasMaxLength(TaxDeadlineTemplate.TitleMaxLength);
        builder.Property(d => d.DueOn).IsRequired();
        builder.Property(d => d.NoticeDays).IsRequired();
        builder.Property(d => d.Status).IsRequired().HasConversion<int>();
        builder.Property(d => d.StatusChangedAt);
        builder.Property(d => d.StatusChangedByProfessionalId);
        builder.Property(d => d.CreatedAt).IsRequired();
        builder.Property(d => d.UpdatedAt);

        // Una plantilla genera un solo vencimiento por fecha.
        builder.HasIndex(d => new { d.TemplateId, d.DueOn }).IsUnique();
        builder.HasIndex(d => new { d.TaxEntityId, d.DueOn });

        builder.HasOne<TaxDeadlineTemplate>()
            .WithMany()
            .HasForeignKey(d => d.TemplateId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<TaxEntity>()
            .WithMany()
            .HasForeignKey(d => d.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
