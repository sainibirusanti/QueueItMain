import express from 'express';
import { register, login, getMe, getDemoAccounts, quickDemoLogin } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.get('/demo-accounts', getDemoAccounts);
router.post('/demo-login', quickDemoLogin);

export default router;
