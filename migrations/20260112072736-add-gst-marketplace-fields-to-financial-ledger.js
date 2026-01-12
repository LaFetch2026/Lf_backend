"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("financial_ledgers", "sellingPrice", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "Amount paid by customer (GST inclusive)",
    });

    await queryInterface.addColumn("financial_ledgers", "basePrice", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "Taxable value excluding GST",
    });

    await queryInterface.addColumn("financial_ledgers", "saleGST", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "GST collected from buyer (seller output GST)",
    });

    await queryInterface.addColumn("financial_ledgers", "commissionExclGST", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "Marketplace commission excluding GST",
    });

    await queryInterface.addColumn("financial_ledgers", "commissionGST", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "GST @18% on commission (seller ITC)",
    });

    await queryInterface.addColumn("financial_ledgers", "commissionInclGST", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "Total commission invoice value (incl GST)",
    });

    await queryInterface.addColumn("financial_ledgers", "tcsRate", {
      type: Sequelize.DECIMAL(5, 2),
      allowNull: false,
      defaultValue: 1.0,
      comment: "TCS rate under Section 52 of CGST",
    });

    await queryInterface.addColumn("financial_ledgers", "tcsAmount", {
      type: Sequelize.DECIMAL(12, 2),
      allowNull: true,
      comment: "TCS amount deducted on taxable value",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("financial_ledgers", "sellingPrice");
    await queryInterface.removeColumn("financial_ledgers", "basePrice");
    await queryInterface.removeColumn("financial_ledgers", "saleGST");
    await queryInterface.removeColumn("financial_ledgers", "commissionExclGST");
    await queryInterface.removeColumn("financial_ledgers", "commissionGST");
    await queryInterface.removeColumn("financial_ledgers", "commissionInclGST");
    await queryInterface.removeColumn("financial_ledgers", "tcsRate");
    await queryInterface.removeColumn("financial_ledgers", "tcsAmount");
  },
};
