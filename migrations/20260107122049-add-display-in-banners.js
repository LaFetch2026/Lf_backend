module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("collection_banners");

    if (!table.displayFor) {
      await queryInterface.addColumn("collection_banners", "displayFor", {
        type: Sequelize.ARRAY(Sequelize.STRING),
        allowNull: true,
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable("collection_banners");

    if (table.displayFor) {
      await queryInterface.removeColumn("collection_banners", "displayFor");
    }
  },
};
