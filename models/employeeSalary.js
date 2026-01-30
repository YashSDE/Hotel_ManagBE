import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Employee from "./employee.js";
import Users from "./user.js";

const MonthlySalary = sequelize.define(
  "MonthlySalaryBreakdown",
  {
    SalaryID: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
    },
    EmployeeID: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Employee,
        key: "EmployeeID",
      },
    },
    Month: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    TotalSalary: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    AdvanceSalaryDeduction: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    SalaryAfterAdvance: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    LeaveDeduction: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    SalaryPaid: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    PendingSalary: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    LeaveAdjustment: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    AdvanceSalaryGiven: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    LeaveBalance: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    LeaveTaken: {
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
  },
  {
    tableName: "MonthlySalary",
    timestamps: true,
  }
);

MonthlySalary.belongsTo(Employee, { foreignKey: "EmployeeID" });
MonthlySalary.belongsTo(Users, { foreignKey: "createdBy" });
MonthlySalary.belongsTo(Users, { foreignKey: "updatedBy" });

export default MonthlySalary;
