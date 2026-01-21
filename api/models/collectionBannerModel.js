const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");

const collectionBanner = sequelize.define("collection_banners", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  collectionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  imageUrl: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  redirectUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },

  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },

  position: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },

  displayFor: {
    type: DataTypes.ARRAY(DataTypes.STRING),
    allowNull: true,
  },
  mobileImageUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  tile: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1,
  },
});

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("collection_banners created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = collectionBanner;
