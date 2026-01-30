'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('customermenu', 'billing_type', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: 'direct',
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('customermenu', 'billing_type');
  }
};
