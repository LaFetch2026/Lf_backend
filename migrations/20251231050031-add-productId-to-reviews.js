"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      // 1️⃣ Add productId column
      await queryInterface.addColumn("reviews", "productId", {
        type: Sequelize.INTEGER,
        allowNull: false,
      });
    } catch (error) {
      console.warn("⚠️ productId column already exists, skipping...");
    }

    try {
      // 2️⃣ Add foreign key constraint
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
    } catch (error) {
      console.warn(
        "⚠️ fk_reviews_productId constraint already exists, skipping..."
      );
    }

    try {
      // 3️⃣ Unique constraint (userId + productId)
      await queryInterface.addConstraint("reviews", {
        fields: ["userId", "productId"],
        type: "unique",
        name: "unique_user_product_review",
      });
    } catch (error) {
      console.warn(
        "⚠️ unique_user_product_review constraint already exists, skipping..."
      );
    }
  },

  async down(queryInterface, Sequelize) {
    try {
      await queryInterface.removeConstraint(
        "reviews",
        "unique_user_product_review"
      );
    } catch (error) {
      console.warn("⚠️ unique constraint not found, skipping...");
    }

    try {
      await queryInterface.removeConstraint(
        "reviews",
        "fk_reviews_productId"
      );
    } catch (error) {
      console.warn("⚠️ foreign key constraint not found, skipping...");
    }

    try {
      await queryInterface.removeColumn("reviews", "productId");
    } catch (error) {
      console.warn("⚠️ productId column not found, skipping...");
    }
  },
};
