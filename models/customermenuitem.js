import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Customer from "./customer.js";
import HotelMenu from "./hotelmenu.js";
import Hotel from "./hotel.js";
import { Reservation } from "./reservation.js";

const CustomerMenu = sequelize.define(
  "CustomerMenu",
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
    menuId: {
      type: DataTypes.INTEGER,
      allowNull: true,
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
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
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
    billing_type: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'direct',
    },
  },
  {
    tableName: "customermenu",
    timestamps: true,
  }
);

Customer.hasMany(CustomerMenu, { foreignKey: "customer_id" });
CustomerMenu.belongsTo(Customer, { foreignKey: "customer_id" });

HotelMenu.hasMany(CustomerMenu, { foreignKey: "menuId" });
CustomerMenu.belongsTo(HotelMenu, { foreignKey: "menuId" });

// Association with Reservation
Reservation.hasMany(CustomerMenu, { foreignKey: "reservation_id" });
CustomerMenu.belongsTo(Reservation, { foreignKey: "reservation_id" });

export default CustomerMenu;
