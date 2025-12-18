const productCollection = require("./productCollectionModel");
const products = require("./productsModel");
const productVariants = require("./productVariantModel");
const vendors = require("./vendorsModel");

const associateProductCollection = () => {
  // One collection can have many products
  productCollection.hasMany(products, {
    foreignKey: "collectionID",
    as: "products",
  });

  // Each product belongs to one collection
  products.belongsTo(productCollection, {
    foreignKey: "collectionID",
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
};

module.exports = associateProductCollection;
