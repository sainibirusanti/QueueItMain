import mongoose from 'mongoose';
import { isUsingInMemory } from '../config/db.js';
import { inMemoryDB } from '../config/inMemoryDb.js';

const venueSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['Cafeteria', 'Gym', 'Lab', 'Hackathon', 'Event', 'Clinic', 'General'],
    default: 'General'
  },
  location: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  icon: { type: String, default: 'Building' },
  image: { type: String, default: '' },
  openingHours: { type: String, default: '8:00 AM - 10:00 PM' },
  capacity: { type: Number, default: 100 },
  contactInfo: { type: String, default: '' },
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isActive: { type: Boolean, default: true },
  isMaintenance: { type: Boolean, default: false }
}, { timestamps: true });

const MongooseVenue = mongoose.model('Venue', venueSchema);

export const VenueModel = new Proxy(MongooseVenue, {
  get(target, prop) {
    if (isUsingInMemory && inMemoryDB.venues[prop]) {
      return inMemoryDB.venues[prop].bind(inMemoryDB.venues);
    }
    return target[prop];
  }
});

export default VenueModel;
