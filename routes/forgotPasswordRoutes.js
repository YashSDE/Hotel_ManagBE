import express from "express";
import {
  requestPasswordResetUser,
  requestPasswordResetEmployee,
  verifyOTPUser,
  verifyOTPEmployee,
  resetPasswordUser,
  resetPasswordEmployee,
} from "../controllers/forgotPasswordController.js";

const router = express.Router();

// User routes
router.post("/user/request-otp", requestPasswordResetUser);
router.post("/user/verify-otp", verifyOTPUser);
router.post("/user/reset-password", resetPasswordUser);

// Employee routes
router.post("/employee/request-otp", requestPasswordResetEmployee);
router.post("/employee/verify-otp", verifyOTPEmployee);
router.post("/employee/reset-password", resetPasswordEmployee);

export default router;

