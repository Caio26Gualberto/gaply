using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Gaply.Infra.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddPlayerMastery : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "MasteryJson",
                table: "Players",
                type: "jsonb",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "MasteryRefreshedAt",
                table: "Players",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "MasteryJson",
                table: "Players");

            migrationBuilder.DropColumn(
                name: "MasteryRefreshedAt",
                table: "Players");
        }
    }
}
