using System.Collections.Generic;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroNexo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddProfessionalPublicProfile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Bio",
                table: "professionals",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "City",
                table: "professionals",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Country",
                table: "professionals",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CoverageScope",
                table: "professionals",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<List<string>>(
                name: "CoveredProvinces",
                table: "professionals",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'::text[]");

            migrationBuilder.AddColumn<int[]>(
                name: "Crops",
                table: "professionals",
                type: "integer[]",
                nullable: false,
                defaultValue: new int[0]);

            migrationBuilder.AddColumn<string>(
                name: "Province",
                table: "professionals",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<List<string>>(
                name: "Services",
                table: "professionals",
                type: "text[]",
                nullable: false,
                defaultValueSql: "'{}'::text[]");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Bio",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "City",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "Country",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "CoverageScope",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "CoveredProvinces",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "Crops",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "Province",
                table: "professionals");

            migrationBuilder.DropColumn(
                name: "Services",
                table: "professionals");
        }
    }
}
