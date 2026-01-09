module.exports = {
  async up(queryInterface, Sequelize) {
    // banners table
    await queryInterface.addColumn("banners", "mobileImage", {
      type: Sequelize.STRING,
      allowNull: true,
    });

    // collection_banners table
    await queryInterface.addColumn("collection_banners", "mobileImageUrl", {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("banners", "mobileImage");
    await queryInterface.removeColumn("collection_banners", "mobileImageUrl");
  },
};
