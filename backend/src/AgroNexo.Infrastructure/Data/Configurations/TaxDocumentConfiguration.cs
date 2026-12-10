using AgroNexo.Domain.Common;
using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class TaxDocumentConfiguration : IEntityTypeConfiguration<TaxDocument>
{
    public void Configure(EntityTypeBuilder<TaxDocument> builder)
    {
        builder.ToTable("tax_documents");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).ValueGeneratedNever();

        builder.Property(d => d.TaxEntityId).IsRequired();
        builder.Property(d => d.FarmId).IsRequired();
        builder.Property(d => d.Period).IsRequired();
        builder.Property(d => d.Type).IsRequired().HasConversion<int>();
        builder.Property(d => d.Description).HasMaxLength(TaxDocument.DescriptionMaxLength);
        builder.Property(d => d.ChecklistItemId);
        builder.Property(d => d.CampaignId);
        builder.Property(d => d.LotId);
        builder.Property(d => d.StorageKey).HasMaxLength(300);
        builder.Property(d => d.FileName).HasMaxLength(TaxDocumentFileRules.FileNameMaxLength);
        builder.Property(d => d.ContentType).HasMaxLength(50);
        builder.Property(d => d.SizeBytes);
        builder.Property(d => d.Status).IsRequired().HasConversion<int>();
        builder.Property(d => d.ReceivedByProfessionalId);
        builder.Property(d => d.ReviewedAt);
        builder.Property(d => d.ReviewedByProfessionalId);
        builder.Property(d => d.CreatedAt).IsRequired();
        builder.Property(d => d.UpdatedAt);

        builder.Ignore(d => d.HasFile);
        builder.Ignore(d => d.IsReviewed);
        builder.Ignore(d => d.Month);

        builder.HasIndex(d => new { d.TaxEntityId, d.Period });
        builder.HasIndex(d => d.ChecklistItemId);

        builder.HasOne<TaxEntity>()
            .WithMany()
            .HasForeignKey(d => d.TaxEntityId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Farm>()
            .WithMany()
            .HasForeignKey(d => d.FarmId)
            .OnDelete(DeleteBehavior.Restrict);

        // Sacar lo esperado no borra los documentos: quedan sin asignar.
        builder.HasOne<DocumentChecklistItem>()
            .WithMany()
            .HasForeignKey(d => d.ChecklistItemId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
