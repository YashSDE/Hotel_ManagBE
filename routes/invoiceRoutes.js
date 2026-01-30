import { Router } from 'express';
const router = Router();
import { getInvoiceData } from '../controllers/invoiceController.js';

// GET /api/invoice/:id
router.get('/:id', getInvoiceData);

export default router;