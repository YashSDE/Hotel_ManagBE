'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Add invoice_number column to billings table
    await queryInterface.addColumn('billings', 'invoice_number', {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });

    // Add invoice_number column to spa_billings table
    await queryInterface.addColumn('spa_billings', 'invoice_number', {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });

    // Add invoice_number column to food_billings table
    await queryInterface.addColumn('food_billings', 'invoice_number', {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove invoice_number column from billings table
    await queryInterface.removeColumn('billings', 'invoice_number');

    // Remove invoice_number column from spa_billings table
    await queryInterface.removeColumn('spa_billings', 'invoice_number');

    // Remove invoice_number column from food_billings table
    await queryInterface.removeColumn('food_billings', 'invoice_number');
  }
};
