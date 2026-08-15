import Venue from '../models/Venue.js';
import Queue from '../models/Queue.js';

export const getAllVenues = async (req, res) => {
  try {
    const { category, search, includeInactive } = req.query;
    let query = {};

    if (!includeInactive || includeInactive === 'false') {
      query.isActive = true;
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const venues = await Venue.find(query).populate('admins', 'name email');

    // Fetch queues for each venue
    const venueIds = venues.map(v => v._id);
    const queues = await Queue.find({ venueId: { $in: venueIds } });

    const venuesWithQueues = venues.map(venue => {
      const venueQueues = queues.filter(q => q.venueId?.toString() === venue._id.toString());
      const activeQueues = venueQueues.filter(q => q.isActive !== false);
      const totalWaiting = activeQueues.reduce((acc, q) => {
        const waitingCount = q.queue ? q.queue.filter(u => u.status === 'waiting').length : 0;
        return acc + waitingCount;
      }, 0);

      return {
        ...venue.toObject(),
        queues: venueQueues.map(q => ({
          _id: q._id,
          name: q.name,
          category: q.category,
          description: q.description,
          averageServiceTime: q.averageServiceTime,
          isPaused: q.isPaused,
          isActive: q.isActive !== false,
          tokenPrefix: q.tokenPrefix,
          nowServing: q.nowServing,
          nowServingDisplay: q.nowServingDisplay,
          currentServingUser: q.currentServingUser,
          waitingCount: q.queue ? q.queue.filter(u => u.status === 'waiting').length : 0,
          estimatedWaitSeconds: (q.queue ? q.queue.filter(u => u.status === 'waiting').length : 0) * q.averageServiceTime
        })),
        totalQueuesCount: activeQueues.length,
        totalWaitingCount: totalWaiting
      };
    });

    res.json({ success: true, venues: venuesWithQueues });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getVenueById = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id).populate('admins', 'name email');
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }

    const queues = await Queue.find({ venueId: venue._id });

    const queuesFormatted = queues.map(q => ({
      _id: q._id,
      name: q.name,
      category: q.category,
      description: q.description,
      averageServiceTime: q.averageServiceTime,
      isPaused: q.isPaused,
      isActive: q.isActive !== false,
      tokenPrefix: q.tokenPrefix,
      nowServing: q.nowServing,
      nowServingDisplay: q.nowServingDisplay,
      currentServingUser: q.currentServingUser,
      waitingCount: q.queue ? q.queue.filter(u => u.status === 'waiting').length : 0,
      estimatedWaitSeconds: (q.queue ? q.queue.filter(u => u.status === 'waiting').length : 0) * q.averageServiceTime
    }));

    res.json({
      success: true,
      venue: {
        ...venue.toObject(),
        queues: queuesFormatted
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createVenue = async (req, res) => {
  try {
    const {
      name,
      category,
      location,
      description,
      icon,
      image,
      openingHours,
      capacity,
      contactInfo
    } = req.body;

    const venue = await Venue.create({
      name,
      category: category || 'General',
      location,
      description: description || '',
      icon: icon || 'Building',
      image: image || '',
      openingHours: openingHours || '8:00 AM - 10:00 PM',
      capacity: capacity || 100,
      contactInfo: contactInfo || '',
      admins: req.user ? [req.user._id] : [],
      isActive: true
    });

    res.status(201).json({ success: true, venue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateVenue = async (req, res) => {
  try {
    const venue = await Venue.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }
    res.json({ success: true, venue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleVenueStatus = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id);
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }

    venue.isActive = !venue.isActive;
    await venue.save();

    res.json({
      success: true,
      isActive: venue.isActive,
      message: `Venue ${venue.isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteVenue = async (req, res) => {
  try {
    const { permanent } = req.query;

    if (permanent === 'true') {
      const venue = await Venue.findByIdAndDelete(req.params.id);
      if (!venue) {
        return res.status(404).json({ success: false, message: 'Venue not found' });
      }
      // Delete associated queues
      await Queue.deleteMany({ venueId: req.params.id });
      return res.json({ success: true, message: 'Venue and associated counters permanently removed' });
    }

    const venue = await Venue.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }
    res.json({ success: true, message: 'Venue deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- Counter / Queue Sub-resource Management ---

export const addQueueToVenue = async (req, res) => {
  try {
    const { id: venueId } = req.params;
    const { name, category, description, tokenPrefix, averageServiceTime } = req.body;

    const venue = await Venue.findById(venueId);
    if (!venue) {
      return res.status(404).json({ success: false, message: 'Venue not found' });
    }

    const newQueue = await Queue.create({
      name,
      venueId: venue._id,
      category: category || venue.category || 'General',
      description: description || '',
      tokenPrefix: (tokenPrefix || 'Q').toUpperCase(),
      averageServiceTime: Number(averageServiceTime) || 120,
      currentTokenCounter: 0,
      nowServing: 0,
      nowServingDisplay: 'None',
      currentServingUser: null,
      isActive: true,
      isPaused: false,
      queue: []
    });

    res.status(201).json({ success: true, queue: newQueue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateVenueQueue = async (req, res) => {
  try {
    const { queueId } = req.params;
    const updateData = { ...req.body };
    if (updateData.tokenPrefix) {
      updateData.tokenPrefix = updateData.tokenPrefix.toUpperCase();
    }
    if (updateData.averageServiceTime) {
      updateData.averageServiceTime = Number(updateData.averageServiceTime);
    }

    const queue = await Queue.findByIdAndUpdate(queueId, updateData, { new: true });
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue counter not found' });
    }

    res.json({ success: true, queue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteVenueQueue = async (req, res) => {
  try {
    const { queueId } = req.params;
    const { permanent } = req.query;

    if (permanent === 'true') {
      const queue = await Queue.findByIdAndDelete(queueId);
      if (!queue) {
        return res.status(404).json({ success: false, message: 'Queue counter not found' });
      }
      return res.json({ success: true, message: 'Queue counter permanently deleted' });
    }

    const queue = await Queue.findByIdAndUpdate(queueId, { isActive: false }, { new: true });
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue counter not found' });
    }

    res.json({ success: true, message: 'Queue counter deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
