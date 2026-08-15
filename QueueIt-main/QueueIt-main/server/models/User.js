import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { isUsingInMemory } from '../config/db.js';
import { inMemoryDB } from '../config/inMemoryDb.js';

const historySchema = new mongoose.Schema({
  queueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Queue', required: true },
  queueName: { type: String, required: true },
  venueName: { type: String, required: true },
  tokenNumber: { type: Number, required: true },
  displayToken: { type: String, required: true },
  status: {
    type: String,
    enum: ['waiting', 'serving', 'served', 'skipped', 'cancelled'],
    default: 'waiting'
  },
  joinedAt: { type: Date, default: Date.now },
  servedAt: { type: Date },
  rating: { type: Number, min: 1, max: 5 },
  review: { type: String }
}, { _id: true });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user'
  },
  assignedVenue: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue' },
  fcmToken: { type: String },
  history: [historySchema]
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const MongooseUser = mongoose.model('User', userSchema);

// Hybrid model proxy
export const UserModel = new Proxy(MongooseUser, {
  get(target, prop) {
    if (isUsingInMemory && inMemoryDB.users[prop]) {
      return inMemoryDB.users[prop].bind(inMemoryDB.users);
    }
    return target[prop];
  }
});

export default UserModel;
