"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addConstraint("user_fcm_tokens", {
      fields: ["userId", "deviceType"],
      type: "unique",
      name: "unique_user_device_constraint",
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint(
      "user_fcm_tokens",
      "unique_user_device_constraint"
    );
  },
};