import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Guest from "./guest.js";
import Room from "./room.js";
import Hotel from "./hotel.js";

export const Reservation = sequelize.define(
  "Reservation",
  {
    reservation_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      
    },
    guest_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Guest,
        key: "guest_id",
      },
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Room,
        key: "room_id",
      },
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Hotel,
        key: "hotel_id",
      },
    },
    guest_name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    check_in_date: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    check_in_time: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    check_out_date: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    check_out_time: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    number_of_nights: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    room_type: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ac_non_ac: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    tariff_charges: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    food_charges: {
      type: DataTypes.FLOAT,
      defaultValue: 0.0,
      allowNull: true,
    },
    no_of_beds: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    discount: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    payment_mode: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    remark: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    guest_type: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    id_proof_type: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    id_proof_front: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    id_proof_back: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    guest_photo: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(
        "PENDING",
        "CONFIRMED",
        "CANCELLED",
        "CHECKED_IN",
        "CHECKED_OUT",
        "RESERVED"
      ),
      allowNull: false,
    },
    booking_source: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    package: {
      type: DataTypes.ENUM("CONTINENTAL PLAN", "EUROPEAN PLAN"),
      allowNull: true,
    },
    extrabedcharges: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    additional_Note: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    Amount_Advance: {
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0,
    },
    Amount_Status: {
      type: DataTypes.ENUM(
        "PARTIALLY_PENDING",
        "PAID",
        "ADVANCE_PAID",
        "CANCELLED"
      ),
      allowNull: true,
    },
  },
  {
    tableName: "reservations",
    timestamps: true,
  }
);

export default Reservation;
