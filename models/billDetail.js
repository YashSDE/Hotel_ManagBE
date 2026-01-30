import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import { Reservation } from "../models/reservation.js";
import Guest from "../models/guest.js";

const Billing = sequelize.define(
  "Billing",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    reservation_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Reservation,
        key: "reservation_id",
      },
    },
    guest_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: "guests",
        key: "guest_id",
      },
    },
    room_charges: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    room_gst: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    total_room_amount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    food_charges: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    food_gst: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    total_food_amount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    spa_charges: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    spa_gst: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    add_on_charges: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0,
    },
    total_spa_amount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    total_gst_amount: {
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
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "PENDING",
      validate: {
        isIn: [["PENDING", "PAID", "PARTIALLY_PAID", "CANCELLED"]],
      },
    },
    payment_mode: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    additional_note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    pending_amount: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0,
    },
    pendin_received_amount: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0,
    },
    pending_received_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    invoice_number: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    updatedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: "billings",
  }
);

// Define relationships
Billing.belongsTo(Reservation, {
  foreignKey: "reservation_id",
  as: "reservation",
});
Billing.belongsTo(Guest, { foreignKey: "guest_id", as: "guest" });

export default Billing;
