import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Customer from "./customer.js";
import HotelMenu from "./hotelmenu.js";
import Hotel from "./hotel.js";

const FoodBilling = sequelize.define(
  "FoodBilling",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    customer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Customer,
        key: "id",
      },
    },
    dish_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: HotelMenu,
        key: "id",
      },
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
    },
    gst_percentage: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    subtotal: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    final_amount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    discount: {
      type: DataTypes.FLOAT,
      allowNull: false,
      defaultValue: 0,
    },
    billing_status: {
      type: DataTypes.ENUM("PENDING", "PAID", "PARTIALLY_PAID", "CANCELLED"),
      allowNull: false,
      defaultValue: "PENDING",
      validate: {
        isIn: [["PENDING", "PAID", "PARTIALLY_PAID", "CANCELLED"]],
      },
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Hotel,
        key: "hotel_id",
      },
    },
    reservation_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Reservations",
        key: "reservation_id",
      },
    },
    invoice_number: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
  },
  {
    tableName: "food_billings",
    timestamps: true,
  }
);

// Define associations
FoodBilling.belongsTo(Customer, { foreignKey: "customer_id", as: "customer" });
FoodBilling.belongsTo(HotelMenu, { foreignKey: "dish_id", as: "dish" });
FoodBilling.belongsTo(Hotel, { foreignKey: "hotel_id", as: "hotel" });

export default FoodBilling;
