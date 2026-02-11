const products = require("./productsModel");
const productVariants = require("./productVariantModel");
const productCollection = require("./productCollectionModel");
const productCollectionMap = require("./productCollectionMapModel");
const vendors = require("./vendorsModel");
const collectionBanner = require("./collectionBannerModel");
const ProductCollectionDisplay = require("./productCollectionDisplay");

const associateProductCollection = () => {
  // =========================
  // MANY TO MANY (ONLY HERE)
  // =========================
  products.belongsToMany(productCollection, {
    through: productCollectionMap,
    as: "collections",
    foreignKey: "productId",
  });

  productCollection.belongsToMany(products, {
    through: productCollectionMap,
    as: "products",
    foreignKey: "collectionId",
  });

  // =========================
  // JOIN TABLE RELATIONS
  // =========================
  productCollection.hasMany(productCollectionMap, {
    foreignKey: "collectionId",
    as: "productMaps",
  });

  products.hasMany(productCollectionMap, {
    foreignKey: "productId",
    as: "collectionMaps",
  });

  productCollectionMap.belongsTo(products, {
    foreignKey: "productId",
    as: "product",
  });

  productCollectionMap.belongsTo(productCollection, {
    foreignKey: "collectionId",
    as: "collection",
  });

  productCollection.belongsTo(vendors, {
    foreignKey: "vendorId",
    as: "vendor",
  });

  products.hasMany(productVariants, {
    foreignKey: "productId",
    as: "variants",
  });

  productVariants.belongsTo(products, {
    foreignKey: "productId",
  });

  productCollection.hasMany(collectionBanner, {
    foreignKey: "collectionId",
    as: "banners",
  });

  collectionBanner.belongsTo(productCollection, {
    foreignKey: "collectionId",
  });

  productCollection.hasMany(ProductCollectionDisplay, {
    foreignKey: "productCollectionId",
    as: "displayPositions",
  });

  ProductCollectionDisplay.belongsTo(productCollection, {
    foreignKey: "productCollectionId",
    as: "collection",
  });
};

module.exports = associateProductCollection;
