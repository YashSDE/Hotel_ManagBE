import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Users from "../models/user.js";
import User from "../models/user.js";

const Hotel = sequelize.define(
  "Hotel",
  {
    hotel_id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    owner_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: "id",
      },
    },
    hotel_name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    hotel_image: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    total_rooms: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    address: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    star_rating: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    type:{
      type: DataTypes.STRING,
      allowNull: true,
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
    gst_percentage:{
      type: DataTypes.FLOAT,
      allowNull: true,
      defaultValue: 0,
    },
    gst_number:{
      type: DataTypes.STRING,
      allowNull: true,
    },
    approval_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: "hotels",
  }
);

// Define relationships with aliases
Hotel.belongsTo(Users, { foreignKey: "owner_id", as: "owner" }); // Alias for the owner
User.hasMany(Hotel, { foreignKey: "owner_id", as: "hotels" }); // Alias for hotels

Hotel.belongsTo(Users, { foreignKey: "createdBy", as: "creator" }); // Alias for the creator
Hotel.belongsTo(Users, { foreignKey: "updatedBy", as: "updater" }); // Alias for the updater

export default Hotel;
