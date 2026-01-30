'use strict';

export default {
  up: async (queryInterface, Sequelize) => {
    const tableDescription = await queryInterface.describeTable('room_history');
    if (!tableDescription.reservation_id) { // Only add column if it doesn't exist
      await queryInterface.addColumn('room_history', 'reservation_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Reservations',
          key: 'reservation_id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      });
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('room_history', 'reservation_id');
  }
};
