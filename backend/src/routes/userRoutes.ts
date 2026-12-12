import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  changePassword,
  deleteAccount,
  getUserProfile,
  getUserProjects,
} from '../controllers/userController.js';
import { createCheckoutSession } from '../controllers/stripeController.js';

const router = Router();

// User profile and project listing endpoints
router.get('/profile', requireAuth, getUserProfile);
router.get('/projects', requireAuth, getUserProjects);
router.patch('/password', requireAuth, changePassword);
router.delete('/account', requireAuth, deleteAccount);

// Stripe checkout endpoint
router.post('/checkout', requireAuth, createCheckoutSession);

export default router;