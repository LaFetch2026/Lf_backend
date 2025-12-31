const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");

const hsnCodes = sequelize.define("hsn_codes", {
  id: { 
    type: DataTypes.INTEGER, 
    primaryKey: true, 
    autoIncrement: true 
  },
  hsnCode: { 
    type: DataTypes.STRING(8), 
    allowNull: false, 
    unique: true,
    validate: {
      len: [4, 8] // HSN codes are 4-8 digits
    }
  },
  gstRate: { 
    type: DataTypes.DECIMAL(5, 2), 
    allowNull: false,
    validate: {
      min: 0,
      max: 100
    }
  },
  category: { 
    type: DataTypes.STRING(100), 
    allowNull: true
  },
  description: { 
    type: DataTypes.TEXT, 
    allowNull: true 
  },
  isActive: { 
    type: DataTypes.BOOLEAN, 
    defaultValue: true 
  }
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
