// routes/guestRoutes.js
import { Router } from "express";
const router = Router();
import {
  addMenuItemsForCustomer,
  getMenuDetailsByCustomerId,
  updateMenuItemsForCustomer,
  deleteMenuItemsForCustomer,
  deleteMenuItems,
  getMenuDetailsInImage,
} from "../controllers/addmenucustomer.js";

import { auth } from "../middlewares/authMiddleware.js";
import { uploadFiles } from "../utils/multer.js";

router.post("/addMenuItemsForCustomer", auth, addMenuItemsForCustomer);

router.get(
  "/getMenuDetailsByCustomerId/:customer_id",
  getMenuDetailsByCustomerId
);

router.post(
  "/updateMenuItemsForCustomer/:customer_id",
  auth,
  updateMenuItemsForCustomer
);
router.post(
  "/deleteMenuItemsForCustomer/:customer_id",
  auth,
  deleteMenuItemsForCustomer
);
router.post(
  "/menuitem/:customerId/deleteMenuItems/:menuId",
  auth,
  deleteMenuItems
);

router.get(
  "/getMenuDetailsbill/:customer_id",
  uploadFiles,
  getMenuDetailsInImage
);

export default router;
