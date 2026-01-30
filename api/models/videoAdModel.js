const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");

const videoAd = sequelize.define("video_ads", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },

  webVideoURL: {
    type: DataTypes.TEXT,
    allowNull: false,
  },

  mobileVideoURL: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("video_ads table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = videoAd;
