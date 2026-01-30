import { Router } from "express";
const router = Router();
import {
  createContactMessage,
  getAllContactMessages,
  getContactMessageById,
  updateContactMessageStatus,
  updateContactMessage,
  deleteContactMessage,
  getContactMessagesByStatus,
} from "../controllers/contactusController.js";

import { auth } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

// Public route for creating contact messages (no auth required)
router.post("/create", createContactMessage);

// Protected routes for admin operations
router.post("/getAll", ...withContext, getAllContactMessages);
router.post("/getById/:id", ...withContext, getContactMessageById);
router.get("/getByStatus/:status", ...withContext, getContactMessagesByStatus);
router.post("/updateStatus/:id", ...withContext, updateContactMessageStatus);
router.put("/update/:id", ...withContext, updateContactMessage);
router.post("/delete/:id", ...withContext, deleteContactMessage);

export default router;
