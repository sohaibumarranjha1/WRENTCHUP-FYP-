const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const config = require('./config/env');
const pool = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

// Socket handlers
const requestSocket = require('./sockets/requestSocket');
const bidSocket = require('./sockets/bidSocket');
const chatSocket = require('./sockets/chatSocket');

// Routes
const authRoutes = require('./routes/auth');
const requestRoutes = require('./routes/requests');
const bidRoutes = require('./routes/bids');
const appointmentRoutes = require('./routes/appointments');
const chatRoutes = require('./routes/chat');
const adminRoutes = require('./routes/admin');
const vehicleRoutes = require('./routes/vehicles');
const uploadRoutes = require('./routes/uploads');
const reviewRoutes = require('./routes/reviews');
const workshopRoutes = require('./routes/workshops');
const aiRoutes = require('./routes/ai');
const complaintRoutes = require('./routes/complaints');

// Initialize Express
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Expose io on the app so controllers can emit events
app.set && app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ message: '✅ Server is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/workshops', workshopRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/complaints', complaintRoutes);

// Socket.io connection
io.on('connection', (socket) => {
  console.log('✅ User connected:', socket.id);

  // Register socket handlers
  requestSocket(io, socket);
  bidSocket(io, socket);
  chatSocket(io, socket);

  // User joins a room (customer_123, mechanic_456, etc)
  socket.on('joinRoom', (userId, role) => {
    socket.join(`${role}_${userId}`);
    console.log(`👤 ${role} ${userId} joined room`);
  });

  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
  });
});

// Error handler
app.use(errorHandler);

// Start server
const PORT = config.port;
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║  🚗 Vehicle Workshop Backend Server  ║
║         Server Running on ${PORT}        ║
╚════════════════════════════════════════╝
  `);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    pool.end();
    process.exit(0);
  });
});
