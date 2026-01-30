import { DataTypes, HasMany } from "sequelize";
import sequelize from "../config/database.js";
import Users from "./user.js";
import Hotel from "./hotel.js";
import e from "express";

const Employee = sequelize.define(
  "Employee",
  {
    EmployeeID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
    },
    EmployeeName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM(
        "RECEPTIONIST",
        "MANAGER",
        "HOUSEKEEPER",
        "SUPERVISOR",
        "SPA",
        "ELECTRICIAN",
        "PLUMBER",
        "KITCHEN STAFF",
        "COOK",
        "FOOD AND BEVERAGE",
        "SECURITY"
      ),
      allowNull: false,
    },

    DateOfJoining: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    BasicSalary: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    Allowances: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    Deductions: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },

    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Users,
        key: "id",
      },
    },
    updatedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Users,
        key: "id",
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
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "8329",
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    otp: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    otpExpiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    otpVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    otpAttempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  },
  {
    tableName: "Employee",
    timestamps: true,
  }
);

Employee.belongsTo(Users, { foreignKey: "createdBy" });
Employee.belongsTo(Users, { foreignKey: "updatedBy" });

Employee.belongsTo(Hotel, { foreignKey: "hotel_id" });

export default Employee;
