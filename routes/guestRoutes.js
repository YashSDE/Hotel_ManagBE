// routes/guestRoutes.js

import express from "express";
import guestController from "../controllers/guestController.js";
import { uploadFiles } from "../utils/multer.js";
import { auth } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";

const router = express.Router();

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

// Define routes for guest operations
router.post("/addguests", ...withContext, uploadFiles, guestController.createGuest);
router.get("/guests", ...withContext, guestController.getAllGuests);
router.post("/getguests/:id", ...withContext, guestController.getGuestById);
router.post("/updateguests/:id", ...withContext, uploadFiles, guestController.updateGuest);
router.post("/deleteguests/:id", ...withContext, guestController.deleteGuest);
router.post("/getallguests", ...withContext, guestController.getAllGuestsparticultfields);
router.get("/guest/:mobile_number", ...withContext, guestController.getGuestByMobileNumber);


export default router;
