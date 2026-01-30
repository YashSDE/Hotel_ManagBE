'use strict';

export default {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('room_history', {
      history_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      room_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'rooms',
          key: 'room_id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      room_number: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      room_type: {
        type: Sequelize.ENUM("SINGLE", "DOUBLE", "SUITE"),
        allowNull: true,
      },
      ac_no_ac: {
        type: Sequelize.ENUM("AC", "NON-AC"),
        allowNull: false,
      },
      roomstatus: {
        type: Sequelize.ENUM("AVAILABEL", "OCCUPIED", "UNDER MAINTAINANCE"),
      },
      tariff: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      changedBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      changeTimestamp: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      }
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('room_history');
  }
}; 