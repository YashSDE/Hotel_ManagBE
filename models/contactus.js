import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const Contactus = sequelize.define(
  "Contactus",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        isEmail: true,
      },
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("NEW", "INPROGRESS", "CLOSED"),
      allowNull: false,
      defaultValue: "NEW",
    },
  },
  {
    tableName: "contactus",
    timestamps: true,
  }
);

export default Contactus;
