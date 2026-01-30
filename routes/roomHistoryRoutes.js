import express from 'express';
import { getAllRoomHistory, getRoomHistory, getRoomHistoryByDateRange } from '../controllers/roomHistoryController.js';
import { auth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Get all room history entries with pagination
router.get('/getAllHistory', auth, getAllRoomHistory);

// Get history for a specific room
router.get('/room/:roomId', auth, getRoomHistory);

// Get history entries between two dates
router.get('/dateRange', auth, getRoomHistoryByDateRange);

export default router; 