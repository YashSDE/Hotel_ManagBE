import express from "express";
import {
  createSpaAppointment,
  getAllSpaAppointments,
  updateSpaAppointment,
  deleteSpaAppointment,
  exportSpaAppointmentsByDateRange,
} from "../controllers/spaAppointmentController.js";
import { auth } from "../middlewares/authMiddleware.js";
import {
  setHotelContext,
  setDatabaseContext,
} from "../middlewares/hotelContext.js";

const router = express.Router();

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

router.post("/addappointment", ...withContext, createSpaAppointment);
router.post("/appointments", ...withContext, getAllSpaAppointments);
router.post("/updateappointment/:id", ...withContext, updateSpaAppointment);
router.post("/deleteappointment/:id", ...withContext, deleteSpaAppointment);
router.post("/export", exportSpaAppointmentsByDateRange);
export default router;
