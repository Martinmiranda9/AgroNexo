using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class DocumentChecklistItemConfiguration : IEntityTypeConfiguration<DocumentChecklistItem>
{
    public void Configure(EntityTypeBuilder<DocumentChecklistItem> builder)
    {
        builder.ToTable("document_checklist_items");

        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).ValueGeneratedNever();

        builder.Property(i => i.TaxEntityId).IsRequired();
        builder.Property(i => i.Type).IsRequired().HasConversion<int>();
        builder.Property(i => i.Description).HasMaxLength(DocumentChecklistItem.DescriptionMaxLength);
        builder.Property(i => i.FromPeriod).IsRequired();
        builder.Property(i => i.UntilPeriod);
        builder.Property(i => i.CreatedAt).IsRequired();
        builder.Property(i => i.UpdatedAt);

        builder.Ignore(i => i.IsActive);

        builder.HasIndex(i => i.TaxEntityId);

        builder.HasOne<TaxEntity>()
            .WithMany()
            .HasForeignKey(i => i.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
