"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // hsnCode
    try {
      await queryInterface.addColumn("order_items", "hsnCode", {
        type: Sequelize.STRING(8),
        allowNull: true,
        comment: "HSN code at time of purchase",
      });
    } catch {
      console.warn("hsnCode already exists, skipping");
    }

    //statutoryGSTRate
    try {
      await queryInterface.addColumn(
        "order_items",
        "statutoryGSTRate",
        {
          type: Sequelize.DECIMAL(5, 2),
          allowNull: true,
          comment:
            "Original HSN GST rate (for audit, even if not applied)",
        }
      );
    } catch {
      console.warn(" statutoryGSTRate already exists, skipping");
    }

    //gstRate
    try {
      await queryInterface.addColumn("order_items", "gstRate", {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment:
          "Actually applied GST rate at time of purchase",
      });
    } catch {
      console.warn(" gstRate already exists, skipping");
    }

    // 4️⃣ gstAmount
    try {
      await queryInterface.addColumn("order_items", "gstAmount", {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
        comment: "Calculated GST amount for this item",
      });
    } catch {
      console.warn(" gstAmount already exists, skipping");
    }

    //gstRuleApplied ENUM
    try {
      await queryInterface.addColumn(
        "order_items",
        "gstRuleApplied",
        {
          type: Sequelize.ENUM(
            "EXEMPT",
            "VALUE_BASED",
            "HSN_BASED"
          ),
          allowNull: true,
          comment:
            "Type of GST rule applied: EXEMPT, VALUE_BASED, or HSN_BASED",
        }
      );
    } catch {
      console.warn(
        " gstRuleApplied already exists, skipping"
      );
    }
  },

  async down(queryInterface, Sequelize) {
    // Rollback in reverse order

    try {
      await queryInterface.removeColumn(
        "order_items",
        "gstRuleApplied"
      );
    } catch {}

    try {
      await queryInterface.removeColumn(
        "order_items",
        "gstAmount"
      );
    } catch {}

    try {
      await queryInterface.removeColumn(
        "order_items",
        "gstRate"
      );
    } catch {}

    try {
      await queryInterface.removeColumn(
        "order_items",
        "statutoryGSTRate"
      );
    } catch {}

    try {
      await queryInterface.removeColumn(
        "order_items",
        "hsnCode"
      );
    } catch {}

    // Clean up ENUM type (Postgres)
    try {
      await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_order_items_gstRuleApplied";'
      );
    } catch {}
  },
};
