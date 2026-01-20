"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // =========================
    // settlements.itemPrice
    // =========================
    await queryInterface.changeColumn("settlements", "itemPrice", {
      type: Sequelize.DECIMAL(10, 2),
      defaultValue: 0,
    });

    // =========================
    // financial_ledger.itemPrice
    // =========================
    await queryInterface.changeColumn("financial_ledgers", "itemPrice", {
      type: Sequelize.DECIMAL(10, 2),
      defaultValue: 0,
    });
  },

  async down(queryInterface, Sequelize) {
    // Rollback to old precision (NOT recommended, but required for down)
    await queryInterface.changeColumn("settlements", "itemPrice", {
      type: Sequelize.DECIMAL(5, 2),
      defaultValue: 0,
    });

    await queryInterface.changeColumn("financial_ledger", "itemPrice", {
      defaultValue: 0,
    });
  },
};
