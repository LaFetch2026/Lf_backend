const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");
const brands = require("./brandsModel.js");
const category = require("./categoryModel.js");
const vendors = require("./vendorsModel.js");

const products = sequelize.define("products", {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

  type: { type: DataTypes.STRING, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  shortDescription: { type: DataTypes.STRING, allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  slug: { type: DataTypes.STRING, allowNull: true },

  superCatId: { type: DataTypes.INTEGER, allowNull: true },
  catId: { type: DataTypes.INTEGER, allowNull: true },
  subCatId: { type: DataTypes.INTEGER, allowNull: true },
  brandId: { type: DataTypes.INTEGER, allowNull: true },
  
  // HSN Code for GST calculation
  // Required ONLY when isValueBasedGSTEligible = false
  // Optional when isValueBasedGSTEligible = true
  hsnCodeId: { 
    type: DataTypes.INTEGER, 
    allowNull: true, // Nullable because value-based GST products don't need HSN
    comment: 'HSN code - required only when value-based GST is not enabled'
  },
  
  // Flag indicating if product uses value-based GST (5% for ≤₹2500, 18% for >₹2500)
  // If true: GST is calculated based on price threshold, HSN code is optional
  // If false: GST is calculated based on HSN code (HSN code is mandatory)
  isValueBasedGSTEligible: { 
    type: DataTypes.BOOLEAN, 
    allowNull: false,
    defaultValue: false,
    comment: 'If true: use value-based GST (5% for ≤₹2500, 18% for >₹2500). If false: use HSN-based GST'
  },

  status: { type: DataTypes.BOOLEAN, defaultValue: false },
  tags: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true },
  publishedAt: { type: DataTypes.STRING, allowNull: false },

  imageUrls: { type: DataTypes.ARRAY(DataTypes.TEXT), allowNull: true },

  isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false },
  rating: { type: DataTypes.FLOAT, defaultValue: 0 },
  numReviews: { type: DataTypes.INTEGER, defaultValue: 0 },

  shopifyProductId: { type: DataTypes.STRING, allowNull: true },
  shopifyHandle: { type: DataTypes.STRING, allowNull: true },
  shopifyCreatedAt: { type: DataTypes.DATE, allowNull: true },
  shopifyUpdatedAt: { type: DataTypes.DATE, allowNull: true },

  seoTitle: { type: DataTypes.STRING, allowNull: true },
  seoDescription: { type: DataTypes.TEXT, allowNull: true },
  sku: { type: DataTypes.STRING, allowNull: true },
  lfSku: { type: DataTypes.STRING, allowNull: true },

  targetGenders: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true },
  fabrics: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true },
  colorPatterns: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true },
  basePrice: { type: DataTypes.FLOAT, allowNull: true },

  hasCOD: { type: DataTypes.BOOLEAN, allowNull: true },
  hasExchange: { type: DataTypes.BOOLEAN, allowNull: true },
  exchangeDays: { type: DataTypes.INTEGER, allowNull: true },
  manufacturingAmount: { type: DataTypes.FLOAT, allowNull: true },
  mrp: { type: DataTypes.FLOAT, allowNull: true },
  msp: { type: DataTypes.FLOAT, allowNull: true },
  lfMsp: { type: DataTypes.FLOAT, allowNull: true },

  netAmount: { type: DataTypes.FLOAT, allowNull: true },

  // dimensions
  weight: { type: DataTypes.FLOAT, allowNull: true },
  length: { type: DataTypes.FLOAT, allowNull: true },
  breadth: { type: DataTypes.FLOAT, allowNull: true },
  height: { type: DataTypes.FLOAT, allowNull: true },

  addedFrom: {
    type: DataTypes.ENUM("admin", "vendor", "shopify"),
    allowNull: true,
  },
  vendorId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
});

// Import hsnCodes after model definition to avoid circular dependency
const hsnCodes = require("./hsnCodesModel.js");

products.belongsTo(brands, { foreignKey: "brandId" });
products.belongsTo(category, { foreignKey: "superCatId" });
products.belongsTo(vendors, { foreignKey: "vendorId" });
products.belongsTo(hsnCodes, { foreignKey: "hsnCodeId", as: "hsnCodeDetails" });

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("products table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = products;
