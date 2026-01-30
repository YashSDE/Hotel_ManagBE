import { Router } from "express";
import {
  createSpaBilling,
  getSpaBillingById,
  getCustomerSpaBillings,
  getHotelSpaBillings,
  updateSpaBilling,
  getSpaBillingByAppointment
} from "../controllers/spaBillingController.js";
import { auth } from "../middlewares/authMiddleware.js";

const router = Router();

// Create a new spa billing
router.post("/spaBilling", auth, createSpaBilling);

// Get spa billing by ID
router.get("/:id", auth, getSpaBillingById);

// Get all spa billings for a customer
router.get("/spaBilling/:customer_id", auth, getCustomerSpaBillings);

// Get all spa billings for a hotel (with pagination and filters)
router.get("/hotel/all", auth, getHotelSpaBillings);

// Update spa billing
router.post("/updateSpaBilling/:id", auth, updateSpaBilling);

router.get(
  "/by-appointment/:appointmentId",
  getSpaBillingByAppointment
);


export default router;
