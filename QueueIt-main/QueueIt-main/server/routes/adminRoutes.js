import express from 'express';
import {
  getAdminQueueDetails,
  serveNext,
  skipUser,
  togglePause,
  addWalkIn,
  validateQR,
  resetQueue,
  getAnalytics
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

export const createAdminRoutes = (io) => {
  const router = express.Router();

  // Admin Queue Actions
  router.get('/queues/:id', protect, authorize('admin', 'superadmin'), getAdminQueueDetails);
  router.patch('/queues/:id/serve', protect, authorize('admin', 'superadmin'), serveNext(io));
  router.patch('/queues/:id/skip', protect, authorize('admin', 'superadmin'), skipUser(io));
  router.patch('/queues/:id/pause', protect, authorize('admin', 'superadmin'), togglePause(io));
  router.post('/queues/:id/walkin', protect, authorize('admin', 'superadmin'), addWalkIn(io));
  router.post('/queues/:id/validate-qr', protect, authorize('admin', 'superadmin'), validateQR);
  router.post('/queues/:id/reset', protect, authorize('admin', 'superadmin'), resetQueue(io));

  // Analytics
  router.get('/stats/queue/:id?', protect, authorize('admin', 'superadmin'), getAnalytics);

  return router;
};

export default createAdminRoutes;
