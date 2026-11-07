using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroNexo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddLotSplitMergeAndTags : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "MergedIntoLotId",
                table: "lots",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ParentLotId",
                table: "lots",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "lot_tags",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FarmId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_lot_tags", x => x.Id);
                    table.ForeignKey(
                        name: "FK_lot_tags_farms_FarmId",
                        column: x => x.FarmId,
                        principalTable: "farms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "lot_tag_links",
                columns: table => new
                {
                    LotId = table.Column<Guid>(type: "uuid", nullable: false),
                    LotTagId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_lot_tag_links", x => new { x.LotId, x.LotTagId });
                    table.ForeignKey(
                        name: "FK_lot_tag_links_lot_tags_LotTagId",
                        column: x => x.LotTagId,
                        principalTable: "lot_tags",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_lot_tag_links_lots_LotId",
                        column: x => x.LotId,
                        principalTable: "lots",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_lot_tag_links_LotTagId",
                table: "lot_tag_links",
                column: "LotTagId");

            migrationBuilder.CreateIndex(
                name: "IX_lot_tags_FarmId",
                table: "lot_tags",
                column: "FarmId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "lot_tag_links");

            migrationBuilder.DropTable(
                name: "lot_tags");

            migrationBuilder.DropColumn(
                name: "MergedIntoLotId",
                table: "lots");

            migrationBuilder.DropColumn(
                name: "ParentLotId",
                table: "lots");
        }
    }
}
