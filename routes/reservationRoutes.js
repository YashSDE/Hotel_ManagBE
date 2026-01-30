import express from "express";
import {
  createReservation,
  getAllReservations,
  getReservationById,
  updateReservation,
  deleteReservation,
  getHotelReservations,
  checkoutReservation,
  checkinReservation,
  getDashboardData,
  updateCheckInTime,
  updateCheckOutTime,
  getActiveReservations,
  getReservationsByDateRange,
} from "../controllers/reservationController.js";
import { auth, isHotelEmployee } from "../middlewares/authMiddleware.js";
import { uploadReservationFiles } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.post(
  "/addreservations",
  auth,
  uploadReservationFiles,
  createReservation
);

router.get("/reservations", getAllReservations);
router.post("/reservations/:id", getReservationById);
router.post(
  "/updatereservations/:id",
  auth,
  uploadReservationFiles,
  updateReservation
);
router.delete("/reservations/:id", deleteReservation);

router.post("/gethotelreservations", auth, getHotelReservations);

// Route to get active reservations for room selection
router.post("/active", auth, getActiveReservations);

router.post("/checkout/:reservation_id", auth, checkoutReservation);
router.post("/checkin/:reservation_id", auth, checkinReservation);

router.post("/dashboard", auth, getDashboardData);

// Route to update check-in time for a specific reservation
router.post("/update-checkin-time", auth, updateCheckInTime);

// Route to update check-out time for a specific reservation
router.post("/update-checkout-time", auth, updateCheckOutTime);

// Route to get reservations by date range
router.post("/by-date-range", auth, getReservationsByDateRange);

export default router;
