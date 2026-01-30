// routes/guestRoutes.js
import { Router } from "express";
const router = Router();
import {
  createSalary,
  getAllSalary,
  getEmployeeSalaryId,
  updateSalary,
  getAllSalariesByEmployeeId,
  getEmployeeMonthlySalaryReport,updateAdvanceSalaryGiven
} from "../controllers/employeesalaryController.js";
import { uploadFiles } from "../utils/multer.js";
import { auth } from "../middlewares/authMiddleware.js";

router.post("/createSalary", auth, createSalary);
router.get("/getAllSalary", auth, getAllSalary);
router.get("/getEmployeeSalaryId/:EmployeeID", auth, getEmployeeSalaryId);
router.post("/updateSalary", auth, updateSalary);
// router.delete("/guests/:id", guestController.deleteGuest);
router.get(
  "/getAllSalariesByEmployeeId/:EmployeeID",
  auth,
  getAllSalariesByEmployeeId
);

router.post(
  "/getEmployeeMonthlySalaryReport",
  auth,
  getEmployeeMonthlySalaryReport
);
router.post(
  "/updateAdvanceSalaryGiven",
  auth,
  updateAdvanceSalaryGiven
);

export default router;
