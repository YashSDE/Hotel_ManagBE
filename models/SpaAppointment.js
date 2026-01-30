import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import SpaService from "./SpaService.js";
import Hotel from "./hotel.js";
import Guest from "./guest.js";
import Customer from "./customer.js";

const SpaAppointment = sequelize.define(
  "SpaAppointment",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    mobile_number: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    service_id: {
      type: DataTypes.INTEGER,
      references: {
        model: "SpaServices",
        key: "id",
      },
      allowNull: false,
    },
    billing_type: {
      type: DataTypes.STRING,
      allowNull: true,
    },

    hotel_id: {
      type: DataTypes.INTEGER,
      references: {
        model: Hotel,
        key: "hotel_id",
      },
      allowNull: true,
    },

    reservation_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Reservations",
        key: "reservation_id",
      },
    },

    guest_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Guests",
        key: "guest_id",
      },
    },

    therapist_name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        len: [1, 100], // Max 100 characters
      },
    },
    appointment_time: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"),
      defaultValue: "PENDING",
    },
    created_by: {
      type: DataTypes.INTEGER,
      references: {
        model: "Users",
        key: "id",
      },
      allowNull: true,
    },
    updated_by: {
      type: DataTypes.INTEGER,
      references: {
        model: "Users",
        key: "id",
      },
      allowNull: true,
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Customer,
        key: "id",
      },
    },
  },
  {
    timestamps: true,
    tableName: "SpaAppointments",
  }
);

// Establish relationship
SpaService.hasMany(SpaAppointment, {
  foreignKey: "service_id",
  onDelete: "CASCADE",
});
SpaAppointment.belongsTo(SpaService, { foreignKey: "service_id" });

// Define the association
SpaAppointment.belongsTo(Guest, {
  foreignKey: "guest_id",
  as: "guest",
});

// After defining the model
SpaAppointment.belongsTo(Customer, { foreignKey: "customer_id" });
SpaAppointment.belongsTo(SpaService, { foreignKey: "service_id" });

export default SpaAppointment;
