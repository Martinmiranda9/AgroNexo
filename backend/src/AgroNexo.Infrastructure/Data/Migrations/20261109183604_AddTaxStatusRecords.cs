using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroNexo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddTaxStatusRecords : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "tax_status_records",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TaxEntityId = table.Column<Guid>(type: "uuid", nullable: false),
                    SisaStatus = table.Column<int>(type: "integer", nullable: false),
                    RenspaStatus = table.Column<int>(type: "integer", nullable: false),
                    ElectronicAddressChecked = table.Column<bool>(type: "boolean", nullable: false),
                    CheckedOn = table.Column<DateOnly>(type: "date", nullable: false),
                    RecordedByProfessionalId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tax_status_records", x => x.Id);
                    table.ForeignKey(
                        name: "FK_tax_status_records_tax_entities_TaxEntityId",
                        column: x => x.TaxEntityId,
                        principalTable: "tax_entities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_tax_status_records_TaxEntityId_CheckedOn",
                table: "tax_status_records",
                columns: new[] { "TaxEntityId", "CheckedOn" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "tax_status_records");
        }
    }
}
