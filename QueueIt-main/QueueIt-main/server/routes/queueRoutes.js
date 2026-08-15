import express from 'express';
import { joinQueue, getQueueStatus, leaveQueue, imLate, rateQueueService } from '../controllers/queueController.js';
import { optionalAuth } from '../middleware/auth.js';

export const createQueueRoutes = (io) => {
  const router = express.Router();

  router.post('/:id/join', optionalAuth, joinQueue(io));
  router.get('/:id/status', optionalAuth, getQueueStatus);
  router.delete('/:id/leave', optionalAuth, leaveQueue(io));
  router.post('/:id/im-late', optionalAuth, imLate(io));
  router.post('/:id/rate', optionalAuth, rateQueueService);

  return router;
};

export default createQueueRoutes;
