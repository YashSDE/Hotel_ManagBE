import Reservation from "../models/reservation";

export default {
    up: async (queryInterface, Sequelize) => {
      await queryInterface.createTable('billings', {
        id: {
          type: Sequelize.INTEGER,
          autoIncrement: true,
          primaryKey: true,
        },
        reservation_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: Reservation,
            key: 'reservation_id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        guest_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
        },
        room_charges: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        room_gst: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        total_room_amount: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        food_charges: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        food_gst: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        total_food_amount: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        spa_charges: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        spa_gst: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        total_spa_amount: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        total_gst_amount: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        subtotal: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        discount: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        final_amount: {
          type: Sequelize.FLOAT,
          allowNull: false,
          defaultValue: 0,
        },
        status: {
          type: Sequelize.STRING,
          allowNull: false,
          defaultValue: "PENDING",
        },
        payment_mode: {
          type: Sequelize.STRING,
          allowNull: true,
        },
        additional_note: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        hotel_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'hotels',
            key: 'hotel_id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        createdBy: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'Users',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL',
        },
        updatedBy: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'Users',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'SET NULL',
        },
        createdAt: {
          type: Sequelize.DATE,
          allowNull: false,
        },
        updatedAt: {
          type: Sequelize.DATE,
          allowNull: false,
        },
      });
    },
  
    down: async (queryInterface, Sequelize) => {
      await queryInterface.dropTable('billings');
    },
  };
  