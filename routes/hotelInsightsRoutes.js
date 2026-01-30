import express from 'express';
import { getHotelInsights } from '../controllers/hotelInsightsController.js';
import { auth } from '../middlewares/authMiddleware.js';
import { setHotelContext, setDatabaseContext } from "../middlewares/hotelContext.js";
// import { verifyToken } from '../middleware/auth.js';

const router = express.Router();

// Route to get hotel insights
// Use auth + context only on protected routes to avoid context errors on public endpoints
const withContext = [auth, setHotelContext, setDatabaseContext];

router.post('/getInsights', ...withContext, getHotelInsights);

export default router; 