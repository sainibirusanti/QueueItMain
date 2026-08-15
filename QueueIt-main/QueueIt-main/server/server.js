import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import { seedDatabase } from './utils/seeder.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import venueRoutes from './routes/venueRoutes.js';
import { createQueueRoutes } from './routes/queueRoutes.js';
import { createAdminRoutes } from './routes/adminRoutes.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Configure Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'PUT']
  }
});

// Middleware
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(morgan('dev'));

// Socket.io Real-Time Event Handlers
io.on('connection', (socket) => {
  console.log(`⚡ Client connected to Socket.IO: ${socket.id}`);

  socket.on('join_queue_room', (queueId) => {
    socket.join(`queue:${queueId}`);
    console.log(`📡 Socket ${socket.id} joined room: queue:${queueId}`);
  });

  socket.on('leave_queue_room', (queueId) => {
    socket.leave(`queue:${queueId}`);
    console.log(`👋 Socket ${socket.id} left room: queue:${queueId}`);
  });

  socket.on('join_venue_room', (venueId) => {
    socket.join(`venue:${venueId}`);
    console.log(`🏢 Socket ${socket.id} joined room: venue:${venueId}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected from Socket.IO: ${socket.id}`);
  });
});

// Pass IO instance to routes
app.use('/api/auth', authRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/queues', createQueueRoutes(io));
app.use('/api/admin', createAdminRoutes(io));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'QueueIt Virtual Queue Management API', timestamp: new Date() });
});

// Global 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server Uncaught Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;

// Initialize Database & Start Server
const startServer = async () => {
  try {
    await connectDB();
    await seedDatabase();

    server.listen(PORT, () => {
      console.log(`
  🚀 QueueIt API Server is running!
  📡 Port: http://localhost:${PORT}
  ⚡ Real-Time WebSockets: Active
  ✨ Environment: ${process.env.NODE_ENV || 'development'}
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
