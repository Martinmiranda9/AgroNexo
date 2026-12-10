using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroNexo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddHarvestYield : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "ExpectedYieldKgPerHa",
                table: "lot_crops",
                type: "numeric(10,2)",
                precision: 10,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "HarvestedHectares",
                table: "lot_crops",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "HarvestedOn",
                table: "lot_crops",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "MoisturePercent",
                table: "lot_crops",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "TotalYieldKg",
                table: "lot_crops",
                type: "numeric(14,2)",
                precision: 14,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "HarvestLotCropId",
                table: "farm_activities",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "HarvestMoisturePercent",
                table: "farm_activities",
                type: "numeric(5,2)",
                precision: 5,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "HarvestedKg",
                table: "farm_activities",
                type: "numeric(14,2)",
                precision: 14,
                scale: 2,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ExpectedYieldKgPerHa",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "HarvestedHectares",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "HarvestedOn",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "MoisturePercent",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "TotalYieldKg",
                table: "lot_crops");

            migrationBuilder.DropColumn(
                name: "HarvestLotCropId",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "HarvestMoisturePercent",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "HarvestedKg",
                table: "farm_activities");
        }
    }
}
