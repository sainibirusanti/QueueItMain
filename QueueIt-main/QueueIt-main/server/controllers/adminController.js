import Queue from '../models/Queue.js';
import Venue from '../models/Venue.js';
import User from '../models/User.js';
import AnalyticsLog from '../models/AnalyticsLog.js';

// Helper to broadcast socket events
const emitQueueUpdate = (io, queue, extraData = {}) => {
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
    queueList: queue.queue,
    ...extraData
  };

  io.to(`queue:${queue._id}`).emit('queue:updated', payload);
  io.to(`venue:${queue.venueId}`).emit('venue:queue_updated', payload);
  io.emit('global:queue_updated', payload);

  // Notify Top 3 users
  waitingUsers.slice(0, 3).forEach((user, index) => {
    io.to(`queue:${queue._id}`).emit('user:turn_approaching', {
      queueId: queue._id,
      queueName: queue.name,
      tokenNumber: user.tokenNumber,
      displayToken: user.displayToken,
      position: index + 1,
      estimatedWaitSeconds: index * queue.averageServiceTime
    });
  });
};

export const getAdminQueueDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const queue = await Queue.findById(id).populate('venueId', 'name location');
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const waiting = queue.queue.filter(u => u.status === 'waiting');
    const served = queue.queue.filter(u => u.status === 'served');
    const skipped = queue.queue.filter(u => u.status === 'skipped');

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
        waitingUsers: waiting,
        servedCount: served.length,
        skippedCount: skipped.length,
        totalQueueCount: queue.queue.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const serveNext = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const queue = await Queue.findById(id).populate('venueId', 'name');
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const venueName = queue.venueId ? queue.venueId.name : 'Venue';

    // 1. If someone was currently serving, finalize their session as served
    if (queue.currentServingUser) {
      const prevId = queue.currentServingUser._id;
      const prevItem = queue.queue.id(prevId);
      if (prevItem && prevItem.status === 'serving') {
        prevItem.status = 'served';
        const now = new Date();
        const waitDuration = Math.round((prevItem.servedAt - prevItem.joinedAt) / 1000) || 0;
        const serviceDuration = Math.round((now - prevItem.servedAt) / 1000) || 0;

        await AnalyticsLog.create({
          queueId: queue._id,
          venueId: queue.venueId._id || queue.venueId,
          queueName: queue.name,
          venueName,
          userId: prevItem.userId,
          userName: prevItem.userName,
          tokenNumber: prevItem.tokenNumber,
          displayToken: prevItem.displayToken,
          isWalkIn: prevItem.isWalkIn,
          joinedAt: prevItem.joinedAt,
          servedAt: prevItem.servedAt,
          completedAt: now,
          waitDurationSeconds: waitDuration,
          serviceDurationSeconds: serviceDuration,
          status: 'served'
        });

        if (prevItem.userId) {
          await User.updateOne(
            { _id: prevItem.userId, 'history.tokenNumber': prevItem.tokenNumber, 'history.queueId': queue._id },
            { $set: { 'history.$.status': 'served', 'history.$.servedAt': now } }
          );
        }
      }
    }

    // 2. Find next waiting user
    const nextUser = queue.queue.find(u => u.status === 'waiting');

    if (!nextUser) {
      queue.currentServingUser = null;
      queue.nowServing = 0;
      queue.nowServingDisplay = 'None';
      await queue.save();

      emitQueueUpdate(io, queue, { eventType: 'queue_empty' });

      return res.json({
        success: true,
        message: 'No more users waiting in the queue',
        nowServing: 'None',
        currentServingUser: null
      });
    }

    // 3. Promote next user to serving
    nextUser.status = 'serving';
    nextUser.servedAt = new Date();

    queue.nowServing = nextUser.tokenNumber;
    queue.nowServingDisplay = nextUser.displayToken;
    queue.currentServingUser = nextUser;

    if (nextUser.userId) {
      await User.updateOne(
        { _id: nextUser.userId, 'history.tokenNumber': nextUser.tokenNumber, 'history.queueId': queue._id },
        { $set: { 'history.$.status': 'serving' } }
      );
    }

    await queue.save();

    // Broadcast audio/turn call event
    if (io) {
      io.to(`queue:${queue._id}`).emit('token:serving', {
        queueId: queue._id,
        queueName: queue.name,
        venueName,
        tokenNumber: nextUser.tokenNumber,
        displayToken: nextUser.displayToken,
        userName: nextUser.userName,
        audioText: `Token ${nextUser.displayToken}, please proceed to ${queue.name}`
      });
    }

    emitQueueUpdate(io, queue);

    res.json({
      success: true,
      message: `Now serving ${nextUser.displayToken} (${nextUser.userName})`,
      nowServing: nextUser.tokenNumber,
      nowServingDisplay: nextUser.displayToken,
      currentServingUser: nextUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const skipUser = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const { ticketId } = req.body;

    const queue = await Queue.findById(id).populate('venueId', 'name');
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    let targetItem = null;

    if (ticketId) {
      targetItem = queue.queue.id(ticketId);
    } else if (queue.currentServingUser) {
      targetItem = queue.queue.id(queue.currentServingUser._id);
    }

    if (!targetItem) {
      return res.status(404).json({ success: false, message: 'No active user to skip' });
    }

    targetItem.status = 'skipped';
    const now = new Date();

    await AnalyticsLog.create({
      queueId: queue._id,
      venueId: queue.venueId._id || queue.venueId,
      queueName: queue.name,
      venueName: queue.venueId ? queue.venueId.name : 'Venue',
      userId: targetItem.userId,
      userName: targetItem.userName,
      tokenNumber: targetItem.tokenNumber,
      displayToken: targetItem.displayToken,
      isWalkIn: targetItem.isWalkIn,
      joinedAt: targetItem.joinedAt,
      completedAt: now,
      status: 'skipped'
    });

    if (targetItem.userId) {
      await User.updateOne(
        { _id: targetItem.userId, 'history.tokenNumber': targetItem.tokenNumber, 'history.queueId': queue._id },
        { $set: { 'history.$.status': 'skipped' } }
      );
    }

    if (queue.currentServingUser && queue.currentServingUser._id.toString() === targetItem._id.toString()) {
      queue.currentServingUser = null;
      queue.nowServing = 0;
      queue.nowServingDisplay = 'None';
    }

    await queue.save();

    if (io) {
      io.to(`queue:${queue._id}`).emit('token:skipped', {
        queueId: queue._id,
        displayToken: targetItem.displayToken,
        userName: targetItem.userName
      });
    }

    emitQueueUpdate(io, queue);

    res.json({
      success: true,
      message: `Token ${targetItem.displayToken} marked as skipped`
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const togglePause = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const queue = await Queue.findById(id);
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    queue.isPaused = !queue.isPaused;
    await queue.save();

    emitQueueUpdate(io, queue);

    res.json({
      success: true,
      isPaused: queue.isPaused,
      message: queue.isPaused ? 'Queue has been paused' : 'Queue has been resumed'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addWalkIn = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const { userName, notes } = req.body;

    const queue = await Queue.findById(id);
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    queue.currentTokenCounter += 1;
    const tokenNumber = queue.currentTokenCounter;
    const displayToken = `${queue.tokenPrefix}-${tokenNumber}`;
    const name = userName ? userName.trim() : `Walk-In Guest #${tokenNumber}`;

    const walkInItem = {
      userName: name,
      isWalkIn: true,
      tokenNumber,
      displayToken,
      joinedAt: new Date(),
      status: 'waiting',
      notes: notes || 'Manual Walk-In Entry'
    };

    queue.queue.push(walkInItem);
    await queue.save();

    const createdItem = queue.queue[queue.queue.length - 1];

    emitQueueUpdate(io, queue);

    res.status(201).json({
      success: true,
      message: 'Walk-in customer added successfully',
      ticket: createdItem
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const validateQR = async (req, res) => {
  try {
    const { id } = req.params;
    let { tokenCode, ticketId, qrData } = req.body;

    // Auto-parse if qrData or tokenCode was passed as raw JSON
    if (qrData && typeof qrData === 'string') {
      try {
        const parsed = JSON.parse(qrData);
        if (parsed.ticketId) ticketId = parsed.ticketId;
        if (parsed.displayToken) tokenCode = parsed.displayToken;
        if (parsed.tokenNumber && !tokenCode) tokenCode = String(parsed.tokenNumber);
      } catch (e) {
        tokenCode = qrData;
      }
    } else if (tokenCode && typeof tokenCode === 'string' && tokenCode.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(tokenCode.trim());
        if (parsed.ticketId) ticketId = parsed.ticketId;
        if (parsed.displayToken) tokenCode = parsed.displayToken;
        if (parsed.tokenNumber && !parsed.displayToken) tokenCode = String(parsed.tokenNumber);
      } catch (e) {
        // keep tokenCode as is
      }
    }

    const queue = await Queue.findById(id).populate('venueId', 'name location');
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    const normalizedSearch = tokenCode ? tokenCode.trim().toLowerCase() : '';

    const item = queue.queue.find(u => {
      if (ticketId && u._id?.toString() === ticketId.toString()) return true;
      if (normalizedSearch) {
        if (u.displayToken?.toLowerCase() === normalizedSearch) return true;
        if (u.tokenNumber?.toString() === normalizedSearch) return true;
        // Check if normalizedSearch has just the number part (e.g. user typed '12' for 'V-12')
        if (u.displayToken?.toLowerCase().endsWith(`-${normalizedSearch}`)) return true;
      }
      return false;
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: `Token "${tokenCode || ticketId}" was not found in active line for ${queue.name}. Please check if the customer joined a different counter.`
      });
    }

    const waitingUsers = queue.queue.filter(u => u.status === 'waiting');
    const position = item.status === 'waiting'
      ? waitingUsers.findIndex(u => u._id?.toString() === item._id?.toString()) + 1
      : (item.status === 'serving' ? 0 : -1);

    res.json({
      success: true,
      valid: true,
      ticket: {
        _id: item._id,
        userName: item.userName,
        userEmail: item.userEmail,
        tokenNumber: item.tokenNumber,
        displayToken: item.displayToken,
        status: item.status,
        position,
        joinedAt: item.joinedAt,
        servedAt: item.servedAt,
        isWalkIn: item.isWalkIn,
        notes: item.notes
      },
      queue: {
        _id: queue._id,
        name: queue.name,
        tokenPrefix: queue.tokenPrefix,
        nowServing: queue.nowServingDisplay,
        venueName: queue.venueId ? queue.venueId.name : 'Venue'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resetQueue = (io) => async (req, res) => {
  try {
    const { id } = req.params;
    const queue = await Queue.findById(id);
    if (!queue) {
      return res.status(404).json({ success: false, message: 'Queue not found' });
    }

    queue.currentTokenCounter = 0;
    queue.nowServing = 0;
    queue.nowServingDisplay = 'None';
    queue.currentServingUser = null;
    queue.queue = [];
    await queue.save();

    emitQueueUpdate(io, queue);

    res.json({ success: true, message: 'Queue counter and line reset successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAnalytics = async (req, res) => {
  try {
    const { id } = req.params;
    const { format } = req.query;

    const query = id ? { queueId: id } : {};
    const logs = await AnalyticsLog.find(query).sort({ completedAt: -1 });

    const totalLogs = logs.length;
    const servedLogs = logs.filter(l => l.status === 'served');
    const skippedLogs = logs.filter(l => l.status === 'skipped');
    const ratedLogs = logs.filter(l => l.rating > 0);

    const avgWaitSeconds = servedLogs.length > 0
      ? Math.round(servedLogs.reduce((acc, l) => acc + (l.waitDurationSeconds || 0), 0) / servedLogs.length)
      : 0;

    const avgServiceSeconds = servedLogs.length > 0
      ? Math.round(servedLogs.reduce((acc, l) => acc + (l.serviceDurationSeconds || 0), 0) / servedLogs.length)
      : 0;

    const avgRating = ratedLogs.length > 0
      ? (ratedLogs.reduce((acc, l) => acc + l.rating, 0) / ratedLogs.length).toFixed(1)
      : '5.0';

    const skipRate = totalLogs > 0 ? Math.round((skippedLogs.length / totalLogs) * 100) : 0;

    // Peak hours calculation (0 to 23 hours)
    const hourlyDistribution = Array(24).fill(0);
    logs.forEach(log => {
      const hour = new Date(log.joinedAt).getHours();
      hourlyDistribution[hour]++;
    });

    const hourlyFormatted = hourlyDistribution.map((count, hour) => ({
      hour: `${hour.toString().padStart(2, '0')}:00`,
      count
    })).filter((_, index) => index >= 8 && index <= 21); // Display 8 AM to 9 PM

    // If CSV export requested
    if (format === 'csv') {
      const headers = ['LogId,QueueName,VenueName,Token,Customer,Status,WaitSecs,ServiceSecs,Rating,JoinedAt,CompletedAt'];
      const rows = logs.map(l => 
        `"${l._id}","${l.queueName}","${l.venueName}","${l.displayToken}","${l.userName || 'Guest'}","${l.status}",${l.waitDurationSeconds || 0},${l.serviceDurationSeconds || 0},${l.rating || ''},"${l.joinedAt}","${l.completedAt}"`
      );
      const csvContent = [headers, ...rows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=queueit_analytics_${id || 'all'}.csv`);
      return res.send(csvContent);
    }

    res.json({
      success: true,
      stats: {
        totalServed: servedLogs.length,
        totalSkipped: skippedLogs.length,
        totalCustomers: totalLogs,
        averageWaitMinutes: Math.round(avgWaitSeconds / 60 * 10) / 10,
        averageWaitSeconds: avgWaitSeconds,
        averageServiceMinutes: Math.round(avgServiceSeconds / 60 * 10) / 10,
        averageServiceSeconds: avgServiceSeconds,
        skipRatePercentage: skipRate,
        averageRating: Number(avgRating),
        totalRatingsCount: ratedLogs.length,
        peakHoursData: hourlyFormatted,
        recentLogs: logs.slice(0, 15)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
