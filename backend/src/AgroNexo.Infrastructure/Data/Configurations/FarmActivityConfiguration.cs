using AgroNexo.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AgroNexo.Infrastructure.Data.Configurations;

public class FarmActivityConfiguration : IEntityTypeConfiguration<FarmActivity>
{
    public void Configure(EntityTypeBuilder<FarmActivity> builder)
    {
        builder.ToTable("farm_activities");

        builder.HasKey(a => a.Id);

        builder.Property(a => a.FarmId).IsRequired();
        builder.Property(a => a.CampaignId);
        builder.Property(a => a.LotId);
        builder.Property(a => a.Type).IsRequired().HasConversion<int>();
        builder.Property(a => a.Title).IsRequired().HasMaxLength(FarmActivity.TitleMaxLength);
        builder.Property(a => a.Notes).HasMaxLength(FarmActivity.NotesMaxLength);
        builder.Property(a => a.Date).IsRequired();
        builder.Property(a => a.Status).IsRequired().HasConversion<int>();
        builder.Property(a => a.CompletedAt);
        builder.Property(a => a.HectaresWorked).HasPrecision(12, 2);
        builder.Property(a => a.AuthorProfessionalId);
        builder.Property(a => a.AssigneeMemberId);
        builder.Property(a => a.AssigneeName).HasMaxLength(FarmActivity.AssigneeNameMaxLength);
        builder.Property(a => a.PlannedDate);
        builder.Property(a => a.Visibility).IsRequired().HasConversion<int>();
        builder.Property(a => a.ExecutedOn);
        builder.Property(a => a.ExecutedHectares).HasPrecision(12, 2);
        builder.Property(a => a.ExecutionNote).HasMaxLength(FarmActivity.NotesMaxLength);
        builder.Property(a => a.HarvestLotCropId);
        builder.Property(a => a.HarvestedKg).HasPrecision(14, 2);
        builder.Property(a => a.HarvestMoisturePercent).HasPrecision(5, 2);
        builder.Property(a => a.CreatedAt).IsRequired();
        builder.Property(a => a.UpdatedAt);

        builder.Ignore(a => a.IsOpen);
        builder.Ignore(a => a.IsFieldLabor);
        builder.Ignore(a => a.IsTask);
        builder.Ignore(a => a.IsPrivate);
        builder.Ignore(a => a.IsWorkOrder);
        builder.Ignore(a => a.HasHarvestProduction);

        builder.HasIndex(a => new { a.FarmId, a.Date });
        builder.HasIndex(a => new { a.FarmId, a.PlannedDate });
        builder.HasIndex(a => a.CampaignId);
        builder.HasIndex(a => a.LotId);
        builder.HasIndex(a => a.AssigneeMemberId);

        builder.HasMany(a => a.Inputs)
            .WithOne()
            .HasForeignKey(i => i.ActivityId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(a => a.Inputs).HasField("_inputs").UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasMany(a => a.StatusChanges)
            .WithOne()
            .HasForeignKey(c => c.ActivityId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Navigation(a => a.StatusChanges).HasField("_statusChanges").UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasOne<Farm>()
            .WithMany()
            .HasForeignKey(a => a.FarmId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Campaign>()
            .WithMany()
            .HasForeignKey(a => a.CampaignId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Lot>()
            .WithMany()
            .HasForeignKey(a => a.LotId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Professional>()
            .WithMany()
            .HasForeignKey(a => a.AuthorProfessionalId)
            .OnDelete(DeleteBehavior.Restrict);

        // Si el responsable deja el equipo, la participación queda como historia y la orden lo sigue nombrando.
        builder.HasOne<FarmMember>()
            .WithMany()
            .HasForeignKey(a => a.AssigneeMemberId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
