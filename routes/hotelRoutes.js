import express from "express";
import {
  registerHotel,
  getAllHotels,
  getHotelsPending,
  updateHotel,
  getHotelById,
  adminApproveHotel,
  deleteHotel,
  getHotelsApproved,
  getHotelsRejected,
  hotelByIdinfo,
  getHotelDetails,
  getCronJobStatusController,
  manualHotelDeactivationController,
  // getInvoiceData
} from "../controllers/hotelController.js";

import { auth, isAdmin } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";
import { uploadAny, uploadSingle } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

router.post("/createHotel", uploadSingle('hotel_image'), registerHotel);
router.get("/getHotels", ...withContext, getAllHotels);

router.get("/pending", ...withContext, isAdmin, getHotelsPending);
router.get("/approved", ...withContext, isAdmin, getHotelsApproved);
router.get("/rejected", ...withContext, isAdmin, getHotelsRejected);

router.post("/getHotelById", ...withContext, getHotelById);
router.post("/updateHotel/:id", ...withContext, uploadAny(), updateHotel);
router.delete("/deleteHotel/:id", ...withContext, deleteHotel);
router.get("/hotelByIdinfo/:id", hotelByIdinfo);
router.post("/getHotelDetails", getHotelDetails);

// router.get("/getInvoiceData/:id", auth, getInvoiceData);

router.post("/adminApproveHotel/:hotel_id", ...withContext, isAdmin, adminApproveHotel);
router.get("/cron-status", ...withContext, isAdmin, getCronJobStatusController);
router.post("/manual-deactivation", ...withContext, isAdmin, manualHotelDeactivationController);

export default router;
