import express from "express";
import {
  createSpaService,
  getAllSpaServices,
  updateSpaService,
  deleteSpaService,
} from "../controllers/spaServiceController.js";
import { auth } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/addservice",auth, createSpaService);
router.post("/services",auth, getAllSpaServices);
router.post("/updateservice/:id",auth, updateSpaService);
router.post("/deleteservice/:id",auth, deleteSpaService);

export default router;
