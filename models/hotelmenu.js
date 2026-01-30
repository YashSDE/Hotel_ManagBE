import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

import Hotel from "../models/hotel.js";
import Employee from "../models/employee.js";

const HotelMenu = sequelize.define(
  "HotelMenu",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    type: {
      type: DataTypes.ENUM(
        "Starter",
        "Main Course",
        "Dessert",
        "Beverage",
        "Breakfast"
      ),
      allowNull: false,
    },
    dish: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    cost: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Employee,
        key: "EmployeeID",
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
    gst: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    updatedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Employee,
        key: "EmployeeID",
      },
    },
  },
  {
    tableName: "hotel_menu",
    timestamps: true,
  }
);

HotelMenu.belongsTo(Hotel, { foreignKey: "hotel_id", as: "hotels" });

export default HotelMenu;
