using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class LotCropConfiguration : IEntityTypeConfiguration<LotCrop>
{
    public void Configure(EntityTypeBuilder<LotCrop> builder)
    {
        builder.ToTable("lot_crops");

        builder.HasKey(c => c.Id);

        // El id lo asigna el dominio; el repositorio agrega el cultivo explícitamente.
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.LotId).IsRequired();
        builder.Property(c => c.CampaignId).IsRequired();
        builder.Property(c => c.Crop).IsRequired().HasConversion<int>();
        builder.Property(c => c.Sequence).IsRequired().HasConversion<int>();
        builder.Property(c => c.Variety).HasMaxLength(LotCrop.VarietyMaxLength);
        builder.Property(c => c.SeedingRate).HasPrecision(12, 2);
        builder.Property(c => c.SeedingRateUnit).HasConversion<int?>();
        builder.Property(c => c.PlannedHectares).IsRequired().HasPrecision(12, 2);
        builder.Property(c => c.PlannedSowingDate);
        builder.Property(c => c.SowingDate);
        builder.Property(c => c.ExpectedHarvestDate);
        builder.Property(c => c.ExpectedYieldKgPerHa).HasPrecision(10, 2);
        builder.Property(c => c.HarvestedHectares).HasPrecision(12, 2);
        builder.Property(c => c.TotalYieldKg).HasPrecision(14, 2);
        builder.Property(c => c.MoisturePercent).HasPrecision(5, 2);
        builder.Property(c => c.HarvestedOn);
        builder.Property(c => c.CreatedAt).IsRequired();
        builder.Property(c => c.UpdatedAt);

        builder.Ignore(c => c.HasHarvestRecord);

        // Uno de primera y uno de segunda por lote y campaña: lo valida el lote (los cultivos viejos se ordenaron al migrar).
        builder.HasIndex(c => new { c.LotId, c.CampaignId });
        builder.HasIndex(c => c.CampaignId);

        builder.HasOne<Campaign>()
            .WithMany()
            .HasForeignKey(c => c.CampaignId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
