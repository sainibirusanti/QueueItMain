import Queue from '../models/Queue.js';
import Venue from '../models/Venue.js';
import User from '../models/User.js';
import AnalyticsLog from '../models/AnalyticsLog.js';

// Helper to broadcast socket events
const emitQueueUpdate = (io, queue) => {
  if (!io) return;
  const waitingUsers = queue.queue.filter(u => u.status === 'waiting');
  
  const payload = {
    queueId: queue._id,
    venueId: queue.venueId,
    name: queue.name,
    isPaused: queue.isPaused,
    nowServing: queue.nowServing,
    nowServingDisplay: queue.nowServingDisplay,
    currentServingUser: queue.currentServingUser,
    waitingCount: waitingUsers.length,
    averageServiceTime: queue.averageServiceTime,
    estimatedWaitSeconds: waitingUsers.length * queue.averageServiceTime,
    queueList: queue.queue
  };

  io.to(`queue:${queue._id}`).emit('queue:updated', payload);
  io.to(`venue:${queue.venueId}`).emit('venue:queue_updated', payload);
  io.emit('global:queue_updated', payload);
};

export const joinQueue = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const { userName, userEmail, notes } = req.body;

    const queue = await Queue.findById(id);
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    if (!queue.isActive) {
      return res.status(400).json({ success: false, message: 'Queue is currently inactive' });
    }

    if (queue.isPaused) {
      return res.status(400).json({ success: false, message: 'Queue is temporarily paused by admin' });
    }

    const userId = req.user ? req.user._id : null;
    const finalUserName = req.user ? req.user.name : (userName || 'Guest User');
    const finalUserEmail = req.user ? req.user.email : (userEmail || '');

    // Check if user is already waiting in this queue
    if (userId) {
      const alreadyWaiting = queue.queue.find(
        u => u.userId && u.userId.toString() === userId.toString() && u.status === 'waiting'
      );
      if (alreadyWaiting) {
        const position = queue.queue.filter(u => u.status === 'waiting' && u.tokenNumber <= alreadyWaiting.tokenNumber).length;
        return res.status(400).json({
          success: false,
          message: 'You are already in this queue!',
          ticket: {
            ...alreadyWaiting.toObject(),
            queueId: queue._id,
            queueName: queue.name,
            position,
            estimatedWaitSeconds: (position - 1) * queue.averageServiceTime
          }
        });
      }
    }

    // Increment token counter
    queue.currentTokenCounter += 1;
    const tokenNumber = queue.currentTokenCounter;
    const displayToken = `${queue.tokenPrefix}-${tokenNumber}`;

    const newQueueItem = {
      userId,
      userName: finalUserName,
      userEmail: finalUserEmail,
      isWalkIn: false,
      tokenNumber,
      displayToken,
      joinedAt: new Date(),
      status: 'waiting',
      notified: false,
      notes: notes || ''
    };

    queue.queue.push(newQueueItem);
    await queue.save();

    const createdItem = queue.queue[queue.queue.length - 1];

    // Compute user position
    const waitingItems = queue.queue.filter(u => u.status === 'waiting');
    const position = waitingItems.findIndex(u => (u._id && createdItem._id && u._id.toString() === createdItem._id.toString()) || u.tokenNumber === createdItem.tokenNumber) + 1;
    const estimatedWaitSeconds = Math.max(0, (position - 1) * queue.averageServiceTime);

    // Save to user history if logged in
    if (userId) {
      const venue = await Venue.findById(queue.venueId);
      await User.findByIdAndUpdate(userId, {
        $push: {
          history: {
            queueId: queue._id,
            queueName: queue.name,
            venueName: venue ? venue.name : 'Venue',
            tokenNumber,
            displayToken,
            status: 'waiting',
            joinedAt: new Date()
          }
        }
      });
    }

    // Emit Socket update
    emitQueueUpdate(io, queue);

    res.status(201).json({
      success: true,
      ticket: {
        _id: createdItem._id,
        queueId: queue._id,
        queueName: queue.name,
        venueId: queue.venueId,
        tokenNumber,
        displayToken,
        userName: finalUserName,
        userEmail: finalUserEmail,
        joinedAt: createdItem.joinedAt,
        status: 'waiting',
        position,
        estimatedWaitSeconds,
        nowServing: queue.nowServing,
        nowServingDisplay: queue.nowServingDisplay
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getQueueStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { tokenNumber, ticketId } = req.query;

    const queue = await Queue.findById(id).populate('venueId', 'name location category');
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const waitingUsers = queue.queue.filter(u => u.status === 'waiting');

    let userTicket = null;
    let position = null;
    let estimatedWaitSeconds = null;

    if (ticketId || tokenNumber || req.user) {
      const found = queue.queue.find(u => {
        if (ticketId && u._id.toString() === ticketId) return true;
        if (tokenNumber && u.tokenNumber === parseInt(tokenNumber)) return true;
        if (req.user && u.userId && u.userId.toString() === req.user._id.toString() && (u.status === 'waiting' || u.status === 'serving')) return true;
        return false;
      });

      if (found) {
        userTicket = found;
        if (found.status === 'waiting') {
          position = waitingUsers.findIndex(u => u._id.toString() === found._id.toString()) + 1;
          estimatedWaitSeconds = Math.max(0, (position - 1) * queue.averageServiceTime);
        } else if (found.status === 'serving') {
          position = 0; // It's your turn!
          estimatedWaitSeconds = 0;
        }
      }
    }

    res.json({
      success: true,
      queue: {
        _id: queue._id,
        name: queue.name,
        venue: queue.venueId,
        category: queue.category,
        description: queue.description,
        isPaused: queue.isPaused,
        isActive: queue.isActive,
        averageServiceTime: queue.averageServiceTime,
        tokenPrefix: queue.tokenPrefix,
        nowServing: queue.nowServing,
        nowServingDisplay: queue.nowServingDisplay,
        currentServingUser: queue.currentServingUser,
        waitingCount: waitingUsers.length,
        totalEstimatedWaitSeconds: waitingUsers.length * queue.averageServiceTime
      },
      userTicket: userTicket ? {
        ...userTicket.toObject(),
        position,
        estimatedWaitSeconds
      } : null
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const leaveQueue = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const { ticketId, tokenNumber } = req.body;

    const queue = await Queue.findById(id);
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const itemIndex = queue.queue.findIndex(u => {
      if (ticketId && u._id.toString() === ticketId) return true;
      if (tokenNumber && u.tokenNumber === parseInt(tokenNumber)) return true;
      if (req.user && u.userId && u.userId.toString() === req.user._id.toString() && u.status === 'waiting') return true;
      return false;
    });

    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Active ticket not found in queue' });
    }

    const targetItem = queue.queue[itemIndex];
    targetItem.status = 'cancelled';
    
    // Log cancellation in Analytics
    await AnalyticsLog.create({
      queueId: queue._id,
      venueId: queue.venueId,
      queueName: queue.name,
      venueName: 'Venue',
      userId: targetItem.userId,
      userName: targetItem.userName,
      tokenNumber: targetItem.tokenNumber,
      displayToken: targetItem.displayToken,
      isWalkIn: targetItem.isWalkIn,
      joinedAt: targetItem.joinedAt,
      completedAt: new Date(),
      status: 'cancelled'
    });

    // Update user history
    if (targetItem.userId) {
      await User.updateOne(
        { _id: targetItem.userId, 'history.tokenNumber': targetItem.tokenNumber, 'history.queueId': queue._id },
        { $set: { 'history.$.status': 'cancelled' } }
      );
    }

    await queue.save();
    emitQueueUpdate(io, queue);

    res.json({ success: true, message: 'Successfully left the queue' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const imLate = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const { ticketId, bumpPositions = 3 } = req.body;

    const queue = await Queue.findById(id);
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const itemIndex = queue.queue.findIndex(u => {
      if (ticketId && u._id.toString() === ticketId) return true;
      if (req.user && u.userId && u.userId.toString() === req.user._id.toString() && u.status === 'waiting') return true;
      return false;
    });

    if (itemIndex === -1) {
      return res.status(404).json({ success: false, message: 'Active ticket not found in queue' });
    }

    const item = queue.queue[itemIndex];
    if (item.status !== 'waiting') {
      return res.status(400).json({ success: false, message: 'Only waiting tickets can be delayed' });
    }

    // Remove from current position
    queue.queue.splice(itemIndex, 1);

    // Calculate target insert index among remaining waiting items
    const waitingIndices = [];
    queue.queue.forEach((u, idx) => {
      if (u.status === 'waiting') waitingIndices.push(idx);
    });

    let targetQueueIndex = queue.queue.length; // default to end
    if (waitingIndices.length > 0) {
      const bumpOffset = Math.min(bumpPositions, waitingIndices.length);
      const targetWaitingIndex = bumpOffset - 1;
      targetQueueIndex = waitingIndices[targetWaitingIndex] + 1;
    }

    queue.queue.splice(targetQueueIndex, 0, item);
    await queue.save();

    emitQueueUpdate(io, queue);

    res.json({
      success: true,
      message: `Delayed turn. You were moved back ${bumpPositions} spots.`,
      ticket: item
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const rateQueueService = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, review, tokenNumber } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    // Update AnalyticsLog
    await AnalyticsLog.findOneAndUpdate(
      { queueId: id, tokenNumber: parseInt(tokenNumber), status: 'served' },
      { rating, review },
      { sort: { completedAt: -1 } }
    );

    // Update user history if logged in
    if (req.user) {
      await User.updateOne(
        { _id: req.user._id, 'history.queueId': id, 'history.tokenNumber': parseInt(tokenNumber) },
        { $set: { 'history.$.rating': rating, 'history.$.review': review } }
      );
    }

    res.json({ success: true, message: 'Thank you for your rating and feedback!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
