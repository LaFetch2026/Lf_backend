"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    /* 1️⃣ Add productId column */
    await queryInterface.addColumn("reviews", "productId", {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    /* 2️⃣ Add foreign key constraint */
    await queryInterface.addConstraint("reviews", {
      fields: ["productId"],
      type: "foreign key",
      name: "fk_reviews_productId",
      references: {
        table: "products",
        field: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    });

    /* 3️⃣ Prevent duplicate reviews per user per product (recommended) */
    await queryInterface.addConstraint("reviews", {
      fields: ["userId", "productId"],
      type: "unique",
      name: "unique_user_product_review",
    });
  },

  async down(queryInterface, Sequelize) {
    /* Rollback safely */

    await queryInterface.removeConstraint(
      "reviews",
      "unique_user_product_review"
    );

    await queryInterface.removeConstraint(
      "reviews",
      "fk_reviews_productId"
    );

    await queryInterface.removeColumn("reviews", "productId");
  },
};
