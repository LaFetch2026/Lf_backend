const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig");

const ProductCollectionDisplay = sequelize.define(
  "product_collection_display",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    productCollectionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    displayFor: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    position: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
);

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("product_collection_display created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = ProductCollectionDisplay;
