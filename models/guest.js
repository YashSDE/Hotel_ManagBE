import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Hotel from "./hotel.js";


const Guest = sequelize.define(
  "Guest",
  {
    guest_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    first_name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    middle_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    last_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    gender: {
      type: DataTypes.ENUM("Male", "Female", "Other"," "),
      allowNull: true,
    },
    date_of_birth: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    age: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    mobile_number: {
      type: DataTypes.STRING(15),
      unique: true,
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    vehicle_number: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    zip_code: {
      type: DataTypes.STRING(10),
      allowNull: true,
    },
    nationality: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    arrive_from: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    departure_to: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    country: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    state: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    purpose_of_visit: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    business_source: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    company_name: {
      type: DataTypes.STRING(100),
      allowNull: true,
      defaultValue: null,
    },
    pax_guests: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      references: {
        model: Hotel,
        key: "hotel_id",
      },
      allowNull: true,
    }
  },
  {
    timestamps: true,
    tableName: "guests",
  }
);

Guest.belongsTo(Hotel, { foreignKey: "hotel_id" });

export default Guest;
