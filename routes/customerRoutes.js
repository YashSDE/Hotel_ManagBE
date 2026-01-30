// routes/guestRoutes.js
import { Router } from "express";
const router = Router();
import {
  addCustomer,
  getAllCustomers,
  deleteCustomer,
} from "../controllers/customerController.js";

import { auth } from "../middlewares/authMiddleware.js";
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";

// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

router.post("/addCustomer", ...withContext, addCustomer);
router.post("/getAllCustomers", ...withContext, getAllCustomers);
// router.get("/getEmployeeById/:EmployeeID", auth, getEmployeeById);
// router.post("/updateEmployee/:EmployeeID", auth, updateEmployee);
router.post("/deleteCustomer/:id", ...withContext, deleteCustomer);

export default router;
