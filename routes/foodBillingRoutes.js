import { Router } from "express";
import {
  createFoodBilling,
  updateFoodBilling,
  getFoodBillingById,
  getCustomerFoodBillings,
  getHotelFoodBillings
} from "../controllers/foodBillingController.js";
import { auth } from "../middlewares/authMiddleware.js";

const router = Router();

// Create a new food billing
router.post("/createFoodBilling", auth, createFoodBilling);

// Update an existing food billing
router.put("/:id", auth, updateFoodBilling);

// Get food billing by ID
router.get("/getFoodBillingById/:id", auth, getFoodBillingById);

// Get all food billings for a customer
router.get("/getCustomerFoodBillings/:customer_id", auth, getCustomerFoodBillings);

// Get all food billings for a hotel (with pagination and filters)
router.get("foodBilling/hotel/all", auth, getHotelFoodBillings);

export default router;
