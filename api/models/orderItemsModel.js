const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");

const order_items = sequelize.define("order_items", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },

  // Relations
  orderId: { type: DataTypes.INTEGER, allowNull: false },
  productId: { type: DataTypes.INTEGER, allowNull: false },
  variantId: { type: DataTypes.INTEGER, allowNull: true },
  warehouseId: { type: DataTypes.INTEGER, allowNull: true },

  // Quantity & Pricing
  quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  tax: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  shippingCost: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0,
    allowNull: true,
  },
  total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },

  // GST/HSN Snapshot (stored at order time for compliance)
  hsnCode: {
    type: DataTypes.STRING(8),
    allowNull: true,
    comment: "HSN code at time of purchase",
  },
  statutoryGSTRate: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    comment: "Original HSN GST rate (for audit, even if not applied)",
  },
  gstRate: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
    comment: "Actually applied GST rate at time of purchase",
  },
  gstAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0,
    comment: "Calculated GST amount for this item",
  },
  gstRuleApplied: {
    type: DataTypes.ENUM("EXEMPT", "VALUE_BASED", "HSN_BASED"),
    allowNull: true,
    comment:
      "Type of GST rule applied: EXEMPT (0%), VALUE_BASED (₹2500 rule), or HSN_BASED",
  },

  // Item-level status
  status: {
    type: DataTypes.STRING,
    defaultValue: "pending",
  },
  vendorStatus: {
    type: DataTypes.ENUM("pending", "accepted", "rejected"),
    allowNull: true,
    comment: "Vendor can accept or reject the order item",
  },

  // Shiprocket fields
  shiprocketOrderId: { type: DataTypes.STRING, allowNull: true },
  shiprocketShipmentId: { type: DataTypes.STRING, allowNull: true },
  shiprocketAwbCode: { type: DataTypes.STRING, allowNull: true },
  shiprocketCourierName: { type: DataTypes.STRING, allowNull: true },
  shiprocketShipmentStatus: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  trackURL: { type: DataTypes.STRING, allowNull: true },

  // Refunds
  razorpayRefundId: { type: DataTypes.STRING, allowNull: true },
  razorpayRefundResponse: { type: DataTypes.JSON, allowNull: true },

  // Cancellation / Return Tracking
  cancelledAt: { type: DataTypes.DATE, allowNull: true },
  internalNote: { type: DataTypes.TEXT, allowNull: true },
  reason: { type: DataTypes.TEXT, allowNull: true },
  invoiceUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("order_items table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = order_items;
