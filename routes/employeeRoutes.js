// routes/guestRoutes.js
import { Router } from "express";
const router = Router();
import {
  createEmployee,
  getAllEmployeesByCreatedBy,
  getEmployeeById,
  updateEmployee,
  loginEmployee
} from "../controllers/employeeController.js";
import { uploadFiles } from "../utils/multer.js";
import { auth } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

router.post("/createEmployee", ...withContext, createEmployee);
router.post("/getAllEmployeesByCreatedBy", ...withContext, getAllEmployeesByCreatedBy);
router.get("/getEmployeeById/:EmployeeID", ...withContext, getEmployeeById);
router.post("/updateEmployee/:EmployeeID", ...withContext, updateEmployee);
router.post("/login", loginEmployee);

// router.delete("/guests/:id", guestController.deleteGuest);

export default router;
