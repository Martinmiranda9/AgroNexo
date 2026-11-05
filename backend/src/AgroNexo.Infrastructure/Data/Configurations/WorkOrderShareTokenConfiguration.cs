using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class WorkOrderShareTokenConfiguration : IEntityTypeConfiguration<WorkOrderShareToken>
{
    public void Configure(EntityTypeBuilder<WorkOrderShareToken> builder)
    {
        builder.ToTable("work_order_share_tokens");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.FarmId).IsRequired();
        builder.Property(t => t.ActivityId).IsRequired();
        builder.Property(t => t.TokenHash).IsRequired().HasMaxLength(64);
        builder.Property(t => t.ExpiresAt).IsRequired();
        builder.Property(t => t.RevokedAt);
        builder.Property(t => t.CreatedByProfessionalId);
        builder.Property(t => t.CreatedAt).IsRequired();
        builder.Property(t => t.UpdatedAt);

        builder.HasIndex(t => t.TokenHash).IsUnique();
        builder.HasIndex(t => t.ActivityId);

        builder.HasOne<FarmActivity>()
            .WithMany()
            .HasForeignKey(t => t.ActivityId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Farm>()
            .WithMany()
            .HasForeignKey(t => t.FarmId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
