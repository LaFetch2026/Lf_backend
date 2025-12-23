const { DataTypes } = require("sequelize");
const { sequelize } = require("../db/dbConfig");

const newsletterSubscribers = sequelize.define("newsletter_subscribers", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
});

// sequelize
//   .sync({ force: false })
//   .then(() => {
//     console.log("newsletter_subscribers table created successfully.");
//   })
//   .catch((err) => {
//     console.error("Error creating table:", err);
//   });

module.exports = newsletterSubscribers;
