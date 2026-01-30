import express from "express";
import {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  deleteRoom,getAllRoomsWithoutPagination
} from "../controllers/roomController.js";

import { auth, isAdmin } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";

const router = express.Router();
// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

// create a new room
router.post("/createRoom", ...withContext, createRoom);

// get all rooms for admin and hotel owner
router.post("/getAllRooms", ...withContext, getAllRooms);
router.post("/getAllRoomsWithoutPagination", ...withContext, getAllRoomsWithoutPagination);

// get room by id for admin and for hotel owner also for the hotel staff
router.get("/getRoomById/:id", ...withContext,  getRoomById);

// update room by id and aslo as per logged in user
router.post("/updateRoom/:id", ...withContext, updateRoom);

// delete room by id and aslo as per logged in user
router.delete("/deleteRoom/:id", ...withContext, deleteRoom);


export default router;
