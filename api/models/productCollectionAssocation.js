const products = require("./productsModel");
const productVariants = require("./productVariantModel");
const productCollection = require("./productCollectionModel");
const ProductCollectionMap = require("./productCollectionMapModel");
const vendors = require("./vendorsModel");
const collectionBanner = require("./collectionBannerModel");

const associateProductCollection = () => {
  products.belongsToMany(productCollection, {
    through: ProductCollectionMap,
    foreignKey: "productId",
    otherKey: "collectionId",
    as: "collections",
  });

  productCollection.belongsToMany(products, {
    through: ProductCollectionMap,
    foreignKey: "collectionId",
    otherKey: "productId",
    as: "products",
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
};

module.exports = associateProductCollection;
