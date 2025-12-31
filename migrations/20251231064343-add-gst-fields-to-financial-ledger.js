"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    // statutoryGSTRate
    try {
      await queryInterface.addColumn("financial_ledgers", "statutoryGSTRate", {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: "Original HSN GST rate",
      });
    } catch {
      console.warn(" statutoryGSTRate already exists, skipping");
    }

    //gstRate
    try {
      await queryInterface.addColumn("financial_ledgers", "gstRate", {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        comment: "Actually applied GST rate",
      });
    } catch {
      console.warn(" gstRate already exists, skipping");
    }

    //  gstAmount
    try {
      await queryInterface.addColumn("financial_ledgers", "gstAmount", {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
        comment: "Total GST amount",
      });
    } catch {
      console.warn(" gstAmount already exists, skipping");
    }

    // 4️⃣ hsnCode
    try {
      await queryInterface.addColumn("financial_ledgers", "hsnCode", {
        type: Sequelize.STRING(8),
        allowNull: true,
        comment: "HSN code at time of transaction",
      });
    } catch {
      console.warn(" hsnCode already exists, skipping");
    }

    //  gstRuleApplied ENUM
    try {
      await queryInterface.addColumn("financial_ledgers", "gstRuleApplied", {
        type: Sequelize.ENUM("EXEMPT", "VALUE_BASED", "HSN_BASED"),
        allowNull: true,
        comment: "Type of GST rule applied",
      });
    } catch {
      console.warn(" gstRuleApplied already exists, skipping");
    }
  },

  async down(queryInterface, Sequelize) {
    // Rollback in reverse order

    try {
      await queryInterface.removeColumn("financial_ledgers", "gstRuleApplied");
    } catch {}

    try {
      await queryInterface.removeColumn("financial_ledgers", "hsnCode");
    } catch {}

    try {
      await queryInterface.removeColumn("financial_ledgers", "gstAmount");
    } catch {}

    try {
      await queryInterface.removeColumn("financial_ledgers", "gstRate");
    } catch {}

    try {
      await queryInterface.removeColumn(
        "financial_ledgers",
        "statutoryGSTRate"
      );
    } catch {}

    try {
      await queryInterface.sequelize.query(
        'DROP TYPE IF EXISTS "enum_financial_ledgers_gstRuleApplied";'
      );
    } catch {}
  },
};
