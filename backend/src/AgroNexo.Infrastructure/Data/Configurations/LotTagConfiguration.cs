using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class LotTagConfiguration : IEntityTypeConfiguration<LotTag>
{
    public void Configure(EntityTypeBuilder<LotTag> builder)
    {
        builder.ToTable("lot_tags");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.FarmId).IsRequired();
        builder.Property(t => t.Name).IsRequired().HasMaxLength(LotTag.NameMaxLength);
        builder.Property(t => t.CreatedAt).IsRequired();
        builder.Property(t => t.UpdatedAt);

        builder.HasIndex(t => t.FarmId);

        builder.HasOne<Farm>()
            .WithMany()
            .HasForeignKey(t => t.FarmId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
