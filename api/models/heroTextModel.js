const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig.js");
const category = require("./categoryModel.js");

const heroText = sequelize.define("hero_texts", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  text: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  superCatId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

heroText.belongsTo(category, { foreignKey: "superCatId" });

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("heroText table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = heroText;
