const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");

const hsnCodes = sequelize.define("hsn_codes", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  hsnCode: {
    type: DataTypes.STRING(8),
    allowNull: false,
    unique: true,
    validate: {
      isNumeric: true,
      len: [4, 8],
    },
  },
  priceThreshold: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0,
    },
  },
  gstRateHigher: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    validate: {
      min: 0,
      max: 100,
    },
  },
  gstRateLower: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    validate: {
      min: 0,
      max: 100,
    },
  },
});

// sequelize
//   .sync({ force: false })
//   .then(() => {
//   console.log("hsn_codes table created successfully.");
// })
// .catch((err) => {
//  console.error("Error creating table:", err);
// });

module.exports = hsnCodes;
