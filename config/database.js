/* eslint-disable no-undef */

import { Sequelize } from "sequelize";
import dotenv from "dotenv";

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
     port: Number(process.env.DB_PORT),
    dialect: "postgres",
    logging: false,
   
  }
);

(async () => {
  try {
    await sequelize.authenticate();
    console.log("Database connection established successfully.");

    // Change force: true to alter: true for safer migrations
    await sequelize.sync({ alter: false }).catch((err) => {
      console.error("Error during sync:", err);
    });
    console.log("Database synced successfully.");
  } catch (error) {
    console.error("Unable to connect to the database:", error);
  } 
})();

export default sequelize;
