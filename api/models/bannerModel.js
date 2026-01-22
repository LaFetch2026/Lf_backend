const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");
const brands = require("./brandsModel.js");
const category = require("./categoryModel.js");
const associateWishlistModels = require("./wishlistAssociations.js");
const associateVendorModels = require("./vendorAssociations.js");
const associateBrandModels = require("./brandAssociation.js");
const associateProductCollection = require("./productCollectionAssocation.js");
const associateOrderModels = require("./orderAssociation.js");
const associateInventoryVariant = require("./inventoryVariantAssociation.js");

const banners = sequelize.define("banners", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  image: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  title: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  categoryId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  brandId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  isCartBanner: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    allowNull: false,
  },
  redirectUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  mobileImage: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

banners.belongsTo(brands, { foreignKey: "brandId" });
banners.belongsTo(category, { foreignKey: "categoryId" });

associateWishlistModels();
associateVendorModels();
associateBrandModels();
associateProductCollection();
associateOrderModels();
associateInventoryVariant();

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("banners table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = banners;
