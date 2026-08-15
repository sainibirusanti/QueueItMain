import mongoose from 'mongoose';
import { isUsingInMemory } from '../config/db.js';
import { inMemoryDB } from '../config/inMemoryDb.js';

const analyticsLogSchema = new mongoose.Schema({
  queueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Queue', required: true },
  venueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', required: true },
  queueName: { type: String, required: true },
  venueName: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String },
  tokenNumber: { type: Number, required: true },
  displayToken: { type: String, required: true },
  isWalkIn: { type: Boolean, default: false },
  joinedAt: { type: Date, required: true },
  servedAt: { type: Date },
  completedAt: { type: Date, default: Date.now },
  waitDurationSeconds: { type: Number, default: 0 },
  serviceDurationSeconds: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['served', 'skipped', 'cancelled'],
    required: true
  },
  rating: { type: Number, min: 1, max: 5 },
  review: { type: String }
}, { timestamps: true });

const MongooseAnalyticsLog = mongoose.model('AnalyticsLog', analyticsLogSchema);

export const AnalyticsLogModel = new Proxy(MongooseAnalyticsLog, {
  get(target, prop) {
    if (isUsingInMemory && inMemoryDB.analyticsLogs[prop]) {
      return inMemoryDB.analyticsLogs[prop].bind(inMemoryDB.analyticsLogs);
    }
    return target[prop];
  }
});

export default AnalyticsLogModel;
