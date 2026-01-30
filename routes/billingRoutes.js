import express from "express";
import {
  createBilling,
  getBillingById,
  getBillingByReservationId,
  getHotelBillings,
  updatePendingPayment,
} from "../controllers/billingController.js";
import { auth } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";

const router = express.Router();

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

// Create a new billing record
router.post("/createBilling", ...withContext, createBilling);

// Get billing by ID
router.get("/getBillingById/:id", ...withContext, getBillingById);

// Get billing by reservation ID
router.get(
  "/getByReservation/:reservation_id",
  ...withContext,
  getBillingByReservationId
);

// Get all billings for a hotel
router.post("/getHotelBillings", ...withContext, getHotelBillings);

// Update pending payment
router.post("/updatePendingPayment", ...withContext, updatePendingPayment);

export default router;
