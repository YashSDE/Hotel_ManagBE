import express from "express";
import {
  registerUser,
  loginUser,
  getUsers,
  updateUserProfile,
  searchUser,
  getUserByUserId,
  getUsersByCreatedBy,CreateUser
} from "../controllers/userController.js";
import { auth } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/createUser", auth,CreateUser);
router.post("/login", loginUser);
router.post("/getAll", auth, getUsers);
router.post("/update", updateUserProfile);
router.post("/getUsers", auth, getUsers);
router.post("/getUserByUserId", auth, getUserByUserId);
router.post("/getUsersByCreatedBy", auth, getUsersByCreatedBy);

export default router;
