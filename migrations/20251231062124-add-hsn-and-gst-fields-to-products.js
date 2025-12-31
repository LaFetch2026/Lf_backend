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

    // Add isValueBasedGSTEligible column
    await queryInterface.addColumn(
      "products",
      "isValueBasedGSTEligible",
      {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment:
          "If true: use value-based GST (5% ≤ ₹2500, 18% > ₹2500). If false: use HSN-based GST",
      }
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("products", "hsnCodeId");
    await queryInterface.removeColumn(
      "products",
      "isValueBasedGSTEligible"
    );
  },
};
