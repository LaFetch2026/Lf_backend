"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("banners", "isCartBanner", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false, // false = normal banner, true = cart banner
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("banners", "isCartBanner");
  },
};
