import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const User = sequelize.define(
  "User",
  {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    mobile: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    password_hash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    hotel_id: { // Add this field
      type: DataTypes.INTEGER,
      allowNull: true, // or false depending on your requirements
    },
    created_by: {
      type: DataTypes.INTEGER,

      allowNull: true,
    },
    updated_by: {
      type: DataTypes.INTEGER,

      allowNull: true,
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
    timestamps: true,
    tableName: "Users",
  }
);

// Self-referencing relationships
User.hasMany(User, {
  foreignKey: "created_by",
  as: "Creator",
  onDelete: "SET NULL",
});
User.hasMany(User, {
  foreignKey: "updated_by",
  as: "Updater",
  onDelete: "SET NULL",
});

export default User;
