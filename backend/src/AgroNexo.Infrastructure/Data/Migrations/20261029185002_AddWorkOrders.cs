using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AgroNexo.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddWorkOrders : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "AssigneeMemberId",
                table: "farm_activities",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AssigneeName",
                table: "farm_activities",
                type: "character varying(120)",
                maxLength: 120,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ExecutedHectares",
                table: "farm_activities",
                type: "numeric(12,2)",
                precision: 12,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "ExecutedOn",
                table: "farm_activities",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ExecutionNote",
                table: "farm_activities",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "PlannedDate",
                table: "farm_activities",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Visibility",
                table: "farm_activities",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "farm_activity_inputs",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ActivityId = table.Column<Guid>(type: "uuid", nullable: false),
                    Position = table.Column<int>(type: "integer", nullable: false),
                    ProductName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                    Type = table.Column<int>(type: "integer", nullable: false),
                    Dose = table.Column<decimal>(type: "numeric(14,4)", precision: 14, scale: 4, nullable: false),
                    DoseUnit = table.Column<int>(type: "integer", nullable: false),
                    AppliedDose = table.Column<decimal>(type: "numeric(14,4)", precision: 14, scale: 4, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_farm_activity_inputs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_farm_activity_inputs_farm_activities_ActivityId",
                        column: x => x.ActivityId,
                        principalTable: "farm_activities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "farm_activity_status_changes",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ActivityId = table.Column<Guid>(type: "uuid", nullable: false),
                    FromStatus = table.Column<int>(type: "integer", nullable: true),
                    ToStatus = table.Column<int>(type: "integer", nullable: false),
                    ChangedByProfessionalId = table.Column<Guid>(type: "uuid", nullable: true),
                    ViaShareLink = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_farm_activity_status_changes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_farm_activity_status_changes_farm_activities_ActivityId",
                        column: x => x.ActivityId,
                        principalTable: "farm_activities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "work_order_share_tokens",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    FarmId = table.Column<Guid>(type: "uuid", nullable: false),
                    ActivityId = table.Column<Guid>(type: "uuid", nullable: false),
                    TokenHash = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RevokedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedByProfessionalId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_work_order_share_tokens", x => x.Id);
                    table.ForeignKey(
                        name: "FK_work_order_share_tokens_farm_activities_ActivityId",
                        column: x => x.ActivityId,
                        principalTable: "farm_activities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_work_order_share_tokens_farms_FarmId",
                        column: x => x.FarmId,
                        principalTable: "farms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_farm_activities_AssigneeMemberId",
                table: "farm_activities",
                column: "AssigneeMemberId");

            migrationBuilder.CreateIndex(
                name: "IX_farm_activities_FarmId_PlannedDate",
                table: "farm_activities",
                columns: new[] { "FarmId", "PlannedDate" });

            migrationBuilder.CreateIndex(
                name: "IX_farm_activity_inputs_ActivityId",
                table: "farm_activity_inputs",
                column: "ActivityId");

            migrationBuilder.CreateIndex(
                name: "IX_farm_activity_status_changes_ActivityId_CreatedAt",
                table: "farm_activity_status_changes",
                columns: new[] { "ActivityId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_work_order_share_tokens_ActivityId",
                table: "work_order_share_tokens",
                column: "ActivityId");

            migrationBuilder.CreateIndex(
                name: "IX_work_order_share_tokens_FarmId",
                table: "work_order_share_tokens",
                column: "FarmId");

            migrationBuilder.CreateIndex(
                name: "IX_work_order_share_tokens_TokenHash",
                table: "work_order_share_tokens",
                column: "TokenHash",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_farm_activities_farm_members_AssigneeMemberId",
                table: "farm_activities",
                column: "AssigneeMemberId",
                principalTable: "farm_members",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_farm_activities_farm_members_AssigneeMemberId",
                table: "farm_activities");

            migrationBuilder.DropTable(
                name: "farm_activity_inputs");

            migrationBuilder.DropTable(
                name: "farm_activity_status_changes");

            migrationBuilder.DropTable(
                name: "work_order_share_tokens");

            migrationBuilder.DropIndex(
                name: "IX_farm_activities_AssigneeMemberId",
                table: "farm_activities");

            migrationBuilder.DropIndex(
                name: "IX_farm_activities_FarmId_PlannedDate",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "AssigneeMemberId",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "AssigneeName",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "ExecutedHectares",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "ExecutedOn",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "ExecutionNote",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "PlannedDate",
                table: "farm_activities");

            migrationBuilder.DropColumn(
                name: "Visibility",
                table: "farm_activities");
        }
    }
}
