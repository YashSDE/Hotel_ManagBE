import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Customer from "./customer.js";
import SpaService from "./SpaService.js";
import Hotel from "./hotel.js";

const SpaBilling = sequelize.define(
  "SpaBilling",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    appointment_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'SpaAppointments',
        key: 'id',
      },
    },
    service_id: { 
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: SpaService,
        key: "id",
      },
    },
    therapist_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    time: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    gst_percentage: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    subtotal: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    discount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    final_amount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Hotel,
        key: "hotel_id",
      },
    },
    invoice_number: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
  },
  {
    tableName: "spa_billings",
    timestamps: true,
  }
);

// Define associations
SpaBilling.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });
SpaBilling.belongsTo(SpaService, { foreignKey: 'service_id', as: 'service' });
SpaBilling.belongsTo(Hotel, { foreignKey: 'hotel_id', as: 'hotel' });

export default SpaBilling;
