import express from 'express';
import {
  getAllVenues,
  getVenueById,
  createVenue,
  updateVenue,
  toggleVenueStatus,
  deleteVenue,
  addQueueToVenue,
  updateVenueQueue,
  deleteVenueQueue
} from '../controllers/venueController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public / discovery
router.get('/', getAllVenues);
router.get('/:id', getVenueById);

// Venue management
router.post('/', protect, authorize('admin', 'superadmin'), createVenue);
router.put('/:id', protect, authorize('admin', 'superadmin'), updateVenue);
router.patch('/:id/status', protect, authorize('admin', 'superadmin'), toggleVenueStatus);
router.delete('/:id', protect, authorize('admin', 'superadmin'), deleteVenue);

// Counter / Queue sub-resource management under venue
router.post('/:id/queues', protect, authorize('admin', 'superadmin'), addQueueToVenue);
router.put('/:venueId/queues/:queueId', protect, authorize('admin', 'superadmin'), updateVenueQueue);
router.delete('/:venueId/queues/:queueId', protect, authorize('admin', 'superadmin'), deleteVenueQueue);

export default router;
