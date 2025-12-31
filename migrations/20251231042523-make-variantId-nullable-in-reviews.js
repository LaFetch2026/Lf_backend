"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn("reviews", "variantId", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("reviews", "variantId", {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
  },
};
