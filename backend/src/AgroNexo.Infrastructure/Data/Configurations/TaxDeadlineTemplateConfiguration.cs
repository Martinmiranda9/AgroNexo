using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class TaxDeadlineTemplateConfiguration : IEntityTypeConfiguration<TaxDeadlineTemplate>
{
    public void Configure(EntityTypeBuilder<TaxDeadlineTemplate> builder)
    {
        builder.ToTable("tax_deadline_templates");

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedNever();

        builder.Property(t => t.TaxEntityId).IsRequired();
        builder.Property(t => t.Kind).IsRequired().HasConversion<int>();
        builder.Property(t => t.Title).HasMaxLength(TaxDeadlineTemplate.TitleMaxLength);
        builder.Property(t => t.Recurrence).IsRequired().HasConversion<int>();
        builder.Property(t => t.DayOfMonth);
        builder.Property(t => t.Month);
        builder.Property(t => t.OnceDate);
        builder.Property(t => t.NoticeDays).IsRequired();
        builder.Property(t => t.StartsOn).IsRequired();
        builder.Property(t => t.IsActive).IsRequired();
        builder.Property(t => t.CreatedAt).IsRequired();
        builder.Property(t => t.UpdatedAt);

        builder.HasIndex(t => t.TaxEntityId);

        builder.HasOne<TaxEntity>()
            .WithMany()
            .HasForeignKey(t => t.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
