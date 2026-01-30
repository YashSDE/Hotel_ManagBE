import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import User from "./user.js";
import Hotel from "./hotel.js";

const SpaService = sequelize.define(
  "SpaService",
  {
    service_name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: false,
      validate: {
        len: [1, 100],
      },
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    duration: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
      },
    },
    created_by: {
      type: DataTypes.INTEGER,
      references: {
        model: User,
        key: "id",
      },
      allowNull: true,
    },
    updated_by: {
      type: DataTypes.INTEGER,
      references: {
        model: User,
        key: "id",
      },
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
    gst: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
  },
  {
    timestamps: true,
    tableName: "SpaServices",
  }
);

// Associations
SpaService.belongsTo(User, {
  foreignKey: "created_by",
  as: "Creator",
  onDelete: "SET NULL",
});
SpaService.belongsTo(User, {
  foreignKey: "updated_by",
  as: "Updater",
  onDelete: "SET NULL",
});
SpaService.belongsTo(Hotel, { foreignKey: "hotel_id" });

export default SpaService;
