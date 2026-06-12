import { Router } from 'express';
import {
  placeOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
  cancelMyOrder,
} from '../controllers/orderController.js';
import { requireUser, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Admin: list all orders / change any order's status.
router.get('/all', requireAdmin, getAllOrders);
router.put('/:id/status', requireAdmin, updateOrderStatus);

// Shopper: place an order, view their own history, cancel their own order.
router.post('/', requireUser, placeOrder);
router.get('/', requireUser, getMyOrders);
router.put('/:id/cancel', requireUser, cancelMyOrder);

export default router;
