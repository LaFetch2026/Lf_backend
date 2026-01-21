"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("order_items", "vendorStatus", {
      type: Sequelize.ENUM("pending", "accepted", "rejected"),
      allowNull: true,
      comment: "Vendor decision on order item",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("order_items", "vendorStatus");

    // Required for Postgres
    await queryInterface.sequelize.query(
      'DROP TYPE IF EXISTS "enum_order_items_vendorStatus";'
    );
  },
};
