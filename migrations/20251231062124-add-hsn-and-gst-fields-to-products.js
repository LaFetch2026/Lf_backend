"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // Add hsnCodeId column
    await queryInterface.addColumn("products", "hsnCodeId", {
      type: Sequelize.INTEGER,
      allowNull: true,
      comment:
        "HSN code - required only when value-based GST is not enabled",
      references: {
        model: "hsn_codes", 
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("products", "hsnCodeId");
  },
};
