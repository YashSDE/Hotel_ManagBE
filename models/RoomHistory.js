import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Room from "./room.js";
import Users from "./user.js";
import { Reservation } from "./reservation.js";

const RoomHistory = sequelize.define(
  "RoomHistory",
  {
    history_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    room_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: Room,
        key: "room_id",
      },
    },
    room_number: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    room_type: {
      type: DataTypes.ENUM("SINGLE", "DOUBLE", "SUITE","DORMETORY","BANQUET HALL"),
      allowNull: true,
    },
    ac_no_ac: {
      type: DataTypes.ENUM("AC", "NON-AC"),
      allowNull: false,
    },
    roomstatus: {
      type: DataTypes.ENUM("AVAILABEL", "OCCUPIED", "UNDER MAINTAINANCE"),
    },
    tariff: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    changedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: Users,
        key: "id",
      },
    },
    changeTimestamp: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    reservation_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
       model: Reservation,
        key: 'reservation_id',
      },
    }
  },
  {
    timestamps: true,
    tableName: "room_history",
  }
);

// Set up associations
RoomHistory.belongsTo(Room, { foreignKey: "room_id" });
RoomHistory.belongsTo(Users, { foreignKey: "changedBy", as: "changer" });


export default RoomHistory; 