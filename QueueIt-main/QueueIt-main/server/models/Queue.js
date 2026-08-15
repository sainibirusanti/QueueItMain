import mongoose from 'mongoose';
import { isUsingInMemory } from '../config/db.js';
import { inMemoryDB } from '../config/inMemoryDb.js';

const userQueueSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String, required: true },
  userEmail: { type: String },
  isWalkIn: { type: Boolean, default: false },
  tokenNumber: { type: Number, required: true },
  displayToken: { type: String, required: true },
  joinedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['waiting', 'serving', 'served', 'skipped', 'cancelled'],
    default: 'waiting'
  },
  notified: { type: Boolean, default: false },
  notes: { type: String, default: '' },
  servedAt: { type: Date }
}, { _id: true });

const queueSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  venueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', required: true },
  category: { type: String, default: 'General' },
  description: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  isPaused: { type: Boolean, default: false },
  averageServiceTime: { type: Number, default: 120 }, // in seconds
  tokenPrefix: { type: String, default: 'Q' },
  currentTokenCounter: { type: Number, default: 0 },
  nowServing: { type: Number, default: 0 },
  nowServingDisplay: { type: String, default: 'None' },
  currentServingUser: { type: userQueueSchema, default: null },
  queue: [userQueueSchema]
}, { timestamps: true });

const MongooseQueue = mongoose.model('Queue', queueSchema);

export const QueueModel = new Proxy(MongooseQueue, {
  get(target, prop) {
    if (isUsingInMemory && inMemoryDB.queues[prop]) {
      return inMemoryDB.queues[prop].bind(inMemoryDB.queues);
    }
    return target[prop];
  }
});

export default QueueModel;
