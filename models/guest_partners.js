import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Guest from "./guest.js";

const GuestPartner = sequelize.define(
  "GuestPartner",
  {
    partner_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    guest_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Guest,
        key: "guest_id",
      },
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    mobile_number: {
      type: DataTypes.STRING(15),
      allowNull: false,
    },
    gender: {
      type: DataTypes.STRING(10),
      allowNull: false,
      validate: {
        isIn: {
          args: [['Male', 'Female', 'Other', 'male', 'female', 'other']],
          msg: "Gender must be Male, Female, or Other"
        }
      },
      set(value) {
        // Capitalize first letter
        if (typeof value === 'string') {
          this.setDataValue('gender', value.charAt(0).toUpperCase() + value.slice(1).toLowerCase());
        }
      }
    },
    id_proof_type: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    id_proof_front: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    id_proof_back: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    partner_photo: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    relationship: {
      type: DataTypes.STRING(50),
      allowNull: false,
    }
  },
  {
    timestamps: true,
    tableName: "GuestPartners",
  }
);

// Define the association with Guest
GuestPartner.belongsTo(Guest, { foreignKey: "guest_id", as: "primary_guest" });
Guest.hasMany(GuestPartner, { foreignKey: "guest_id", as: "partners" });

export default GuestPartner; 