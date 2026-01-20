const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");
const brands = require("./brandsModel.js");
const vendors = require("./vendorsModel.js");
const order_items = require("./orderItemsModel.js");

const financialLedger = sequelize.define("financial_ledger", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },

  // Relations
  orderItemId: { type: DataTypes.INTEGER, allowNull: false },
  brandId: { type: DataTypes.INTEGER, allowNull: false }, // item being exchanged
  vendorId: { type: DataTypes.INTEGER, allowNull: false },

  // ========== EXISTING FIELDS (keep intact) ==========
  totalAmountPaid: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  itemPrice: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  deliveryFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  convenienceFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  taxes: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  commissionRate: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0 },
  commissionEarned: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  netPayableToVendor: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  settlementStatus: {
    type: DataTypes.ENUM("pending", "processing", "settled"),
    defaultValue: "pending",
  },
  settlementId: { type: DataTypes.INTEGER, allowNull: true },

  // ========== NEW FIELDS FOR MARKETPLACE GST COMPLIANCE ==========
  sellingPrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "Amount paid by customer (GST inclusive)",
  },
  basePrice: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "Taxable value excluding GST",
  },
  saleGST: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "GST collected from buyer (seller output GST)",
  },
  commissionExclGST: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "Marketplace commission excluding GST",
  },
  commissionGST: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "GST @18% on commission (seller ITC)",
  },
  commissionInclGST: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "Total commission invoice value (incl GST)",
  },
  tcsRate: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 1.0,
    comment: "TCS rate under Section 52 of CGST",
  },
  tcsAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    comment: "TCS amount deducted on taxable value",
  },

  // ========== GST DETAILS (FOR AUDIT) ==========
  statutoryGSTRate: { 
    type: DataTypes.DECIMAL(5, 2), 
    allowNull: true,
    comment: 'Original HSN GST rate'
  },
  gstRate: { 
    type: DataTypes.DECIMAL(5, 2), 
    allowNull: true,
    comment: 'Actually applied GST rate'
  },
  gstAmount: { 
    type: DataTypes.DECIMAL(10, 2), 
    allowNull: true,
    defaultValue: 0,
    comment: 'Total GST amount'
  },
  hsnCode: { 
    type: DataTypes.STRING(8), 
    allowNull: true,
    comment: 'HSN code at time of transaction'
  },
  gstRuleApplied: {
    type: DataTypes.ENUM('EXEMPT', 'VALUE_BASED', 'HSN_BASED'),
    allowNull: true,
    comment: 'Type of GST rule applied'
  },
});

financialLedger.belongsTo(order_items, { foreignKey: "orderItemId" });
financialLedger.belongsTo(brands, { foreignKey: "brandId" });
financialLedger.belongsTo(vendors, { foreignKey: "vendorId" });

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("financial_ledger table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = financialLedger;
