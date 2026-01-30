import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Hotel from "./hotel.js";
import Users from "../models/user.js";

const Room = sequelize.define(
  "Room",
  {
    room_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    hotel_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Hotel,
        key: "hotel_id",
      },
    },
    room_number: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    room_type: {
      type: DataTypes.ENUM(
        "SINGLE",
        "DOUBLE",
        "SUITE",
        "DORMETORY",
        "BANQUET HALL"
      ),
      allowNull: true,
      defaultValue: "SINGLE",
    },

    ac_no_ac: {
      type: DataTypes.ENUM("AC", "NON-AC"),
      allowNull: false,
    },
    roomstatus: {
      type: DataTypes.ENUM("AVAILABEL", "OCCUPIED", "UNDER MAINTAINANCE"),
      defaultValue: "AVAILABEL",
    },
    tariff: {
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
    room_name: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    timestamps: true,
    tableName: "rooms",
  }
);

Room.belongsTo(Hotel, { foreignKey: "hotel_id" });
Room.belongsTo(Users, { foreignKey: "createdBy" });
Room.belongsTo(Users, { foreignKey: "updatedBy" });

Hotel.hasMany(Room, { foreignKey: "hotel_id" });

Users.hasMany(Room, { foreignKey: "createdBy" });
Users.hasMany(Room, { foreignKey: "updatedBy" });

export default Room;
