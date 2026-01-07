const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig");

const productCollectionMap = sequelize.define(
  "product_collection_maps",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    collectionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
);

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("product_collection_map table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = productCollectionMap;
