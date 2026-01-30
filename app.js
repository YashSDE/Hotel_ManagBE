import express from "express";
import bodyParser from "body-parser";
import sequelize from "./config/database.js";
import userRoutes from "./routes/userRoutes.js";
import HotelRoutes from "./routes/hotelRoutes.js";
import RoomRoutes from "./routes/roomRoutes.js";
import roomHistoryRoutes from "./routes/roomHistoryRoutes.js";
import hotelInsightsRoutes from "./routes/hotelInsightsRoutes.js";
import EmployeeRoutes from "./routes/employeeRoutes.js";
import EmployeeSalaryRoutes from "./routes/employsalaryRoutes.js";
import ReservationRoutes from "./routes/reservationRoutes.js";
import GuestRoutes from "./routes/guestRoutes.js";
import HotelmenuRoutes from "./routes/hotelmenuRoutes.js";
import CustomerRoutes from "./routes/customerRoutes.js";
import Customermenu from "./routes/addmenucustomerRoutes.js";
import SpaAppointment from "./routes/spaAppointmentRoutes.js";
import SpaService from "./routes/spaServiceRoutes.js";
import cors from "cors";
import dotenv from "dotenv";
import initializeAssociations from "./models/associations.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import billingRoutes from "./routes/billingRoutes.js";
import foodBillingRoutes from "./routes/foodBillingRoutes.js";
import spaBillingRoutes from "./routes/spaBillingRoutes.js";
import contactusRoutes from "./routes/contactusRoutes.js";
import forgotPasswordRoutes from "./routes/forgotPasswordRoutes.js";
import { startHotelDeactivationCron } from "./services/hotelCronService.js";

// Load environment variables
dotenv.config();

// Models (ensure these are imported so Sequelize initializes the relationships)
import "./models/user.js";
import "./models/hotel.js";
import "./models/room.js";
import "./models/guest.js";
import "./models/reservation.js";
import "./models/RoomHistory.js";

const app = express();

// Initialize associations after all models are loaded
initializeAssociations();

// CORS options
const corsOptions = {
  origin: "*",
  methods: "GET,POST,PUT,DELETE",
  allowedHeaders: ["Content-Type", "Authorization"],
};

// Enable CORS
app.use(cors(corsOptions));

// If using body-parser, update its config:
app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

app.use("/uploads", express.static("uploads"));

// Routes
app.use("/api/users", userRoutes);
app.use("/api/hotel", HotelRoutes);
app.use("/api/room", RoomRoutes);
app.use("/api/roomHistory", roomHistoryRoutes);
app.use("/api/hotelInsights", hotelInsightsRoutes);
app.use("/api/reservations", ReservationRoutes);
app.use("/api/guests", GuestRoutes);
app.use("/api/Employees", EmployeeRoutes);
app.use("/api/Salary", EmployeeSalaryRoutes);
app.use("/api/Hotelmenu", HotelmenuRoutes);
app.use("/api/Customer", CustomerRoutes);
app.use("/api/Customermenu", Customermenu);
app.use("/api/spaAppointment", SpaAppointment);
app.use("/api/spaService", SpaService);
app.use("/api/invoice", invoiceRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/food-billing", foodBillingRoutes);
app.use("/api/spa-billing", spaBillingRoutes);
app.use("/api/contactus", contactusRoutes);
app.use("/api/forgot-password", forgotPasswordRoutes);

app.get("/", (req, res) => {
  res.send("App is running");
});

const PORT = process.env.PORT || 8001;
sequelize
  .sync({ alter: false })
  // .sync()
  .then(() => {
    console.log("Database synced successfully.");
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      // Start the hotel deactivation cron job
      startHotelDeactivationCron();
    });
  })
  .catch((err) => {
    console.error("Unable to connect to the database:", err);
  });
