const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");
const vendors = require("./vendorsModel.js");

const promos = sequelize.define("promos", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  // BASIC DETAILS

  code: {
    type: DataTypes.STRING,
    allowNull: true, // null => auto-applied promo
    unique: true,
  },

  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  internalNotes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  // PROMO TYPE & BENEFIT

  promoType: {
    type: DataTypes.ENUM(
      "percentage_discount",
      "flat_discount",
      "free_shipping"
    ),
    allowNull: true,
  },

  discountValue: {
    type: DataTypes.FLOAT,
    allowNull: true,
    validate: {
      min: 0,
    },
  },

  maxDiscountCap: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },

  freeShipping: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },

  // ELIGIBILITY RULES

  minCartValue: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },

  firstTimeUsersOnly: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },

  // USAGE LIMITS

  totalUsageLimit: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },

  usageLimitPerUser: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },

  usedCount: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },

  // SCHEDULING & STATE

  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },

  endDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },

  status: {
    type: DataTypes.ENUM("draft", "active", "expired", "inactive"),
    defaultValue: "draft",
  },

  // SCOPE

  vendorId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
});

promos.belongsTo(vendors, { foreignKey: "vendorId" });

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("Promo created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = promos;
