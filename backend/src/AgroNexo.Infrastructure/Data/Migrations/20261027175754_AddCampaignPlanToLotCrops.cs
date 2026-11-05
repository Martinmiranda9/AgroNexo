using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroNexo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddCampaignPlanToLotCrops : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_lot_crops_LotId_CampaignId_Crop",
                table: "lot_crops");

            migrationBuilder.AddColumn<decimal>(
                name: "PlannedHectares",
                table: "lot_crops",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<DateOnly>(
                name: "PlannedSowingDate",
                table: "lot_crops",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "SeedingRate",
                table: "lot_crops",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SeedingRateUnit",
                table: "lot_crops",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Sequence",
                table: "lot_crops",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "Variety",
                table: "lot_crops",
                type: "character varying(80)",
                maxLength: 80,
                nullable: true);

            // Los cultivos que ya estaban planifican todo el lote, y el que se siembra antes en el lote y campaña va de
            // primera; los siguientes, de segunda.
            migrationBuilder.Sql("""
                UPDATE lot_crops c SET "PlannedHectares" = l."Hectares"
                FROM lots l WHERE l."Id" = c."LotId";

                UPDATE lot_crops c SET "Sequence" = 1
                FROM (
                    SELECT "Id", ROW_NUMBER() OVER (
                        PARTITION BY "LotId", "CampaignId"
                        ORDER BY "SowingDate" NULLS LAST, "CreatedAt") AS position
                    FROM lot_crops
                ) ordered
                WHERE ordered."Id" = c."Id" AND ordered.position > 1;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_lot_crops_LotId_CampaignId",
                table: "lot_crops",
                columns: new[] { "LotId", "CampaignId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_lot_crops_LotId_CampaignId",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "PlannedHectares",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "PlannedSowingDate",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "SeedingRate",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "SeedingRateUnit",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "Sequence",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "Variety",
                table: "lot_crops");

            migrationBuilder.CreateIndex(
                name: "IX_lot_crops_LotId_CampaignId_Crop",
                table: "lot_crops",
                columns: new[] { "LotId", "CampaignId", "Crop" },
                unique: true);
        }
    }
}
