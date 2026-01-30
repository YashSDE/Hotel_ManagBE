// routes/guestRoutes.js
import { Router } from "express";
const router = Router();
import {
  createMenu,
  getAllMenuItems,
  getMenuById,
  updateMenu,
  DeleteMenu,
} from "../controllers/hotelmenuController.js";

import { auth } from "../middlewares/authMiddleware.js";

router.post("/createMenu", auth, createMenu);
router.get("/getAllMenuItems",auth, getAllMenuItems);
router.get("/getMenuById/:id", getMenuById);
router.post("/updateMenu/:id", auth, updateMenu);
router.post("/DeleteMenu/:id", auth, DeleteMenu);

export default router;
