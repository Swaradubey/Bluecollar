const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Booking = require('./models/Booking');
const bcrypt = require('bcryptjs');

dotenv.config();

async function seedAdmin() {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) {
      console.log('[SeedAdmin] ADMIN_EMAIL or ADMIN_PASSWORD not set, skipping admin seed');
      return;
    }
    const existing = await User.findOne({ email: adminEmail, role: 'admin' });
    if (existing) {
      console.log(`[SeedAdmin] Admin already exists: ${adminEmail}`);
      return;
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);
    await User.create({
      name: 'Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
    });
    console.log(`[SeedAdmin] Admin created: ${adminEmail}`);
  } catch (error) {
    console.error('[SeedAdmin] Error seeding admin:', error.message);
  }
}

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
}));
app.use(express.json());

app.get('/', (req, res) => {
  res.send('WorkerBook backend is running');
});

app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/workers', require('./routes/workerRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

io.on('connection', (socket) => {
  console.log('Socket connected:', socket.id);

  socket.on('joinBookingRoom', ({ bookingId }) => {
    if (!bookingId) return;
    socket.join(`booking_${bookingId}`);
    console.log(`Socket ${socket.id} joined booking_${bookingId}`);
  });

  socket.on('joinTrackingRoom', ({ bookingId }) => {
    if (!bookingId) return;
    socket.join(`booking_${bookingId}`);
    console.log(`Socket ${socket.id} joined tracking room booking_${bookingId}`);
  });

  socket.on('workerLocationUpdate', async ({ bookingId, workerId, latitude, longitude }) => {
    if (!bookingId || !workerId || latitude == null || longitude == null) {
      console.log('Invalid location update payload');
      return;
    }

    try {
      const booking = await Booking.findById(bookingId).select('workerId worker');
      if (!booking) {
        console.log(`Booking ${bookingId} not found`);
        return;
      }
      const assignedWorkerId = booking.workerId || (booking.worker ? booking.worker.toString() : null);
      if (assignedWorkerId !== workerId) {
        console.log(`Worker ${workerId} not assigned to booking ${bookingId}`);
        return;
      }
    } catch (err) {
      console.error('Error validating booking for location update:', err.message);
      return;
    }

    const locationData = {
      workerId,
      latitude: Number(latitude),
      longitude: Number(longitude),
      updatedAt: new Date(),
    };

    const emitData = {
      bookingId,
      workerCurrentLocation: locationData,
    };

    io.to(`booking_${bookingId}`).emit('receiveWorkerLocation', emitData);
    io.to(`tracking_${bookingId}`).emit('receiveWorkerLocation', emitData);

    try {
      await Booking.findByIdAndUpdate(bookingId, {
        workerCurrentLocation: locationData,
      });
    } catch (err) {
      console.error('Error saving worker location:', err.message);
    }
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected:', socket.id);
  });
});

// ── Startup: DB first, then seed, then listen ──────────────────────────
async function start() {
  try {
    await connectDB();
    console.log('[Server] Database connected. Proceeding with startup...');

    await seedAdmin();
  } catch (err) {
    console.error(`[Server] Fatal: ${err.message}`);
    console.error('[Server] Cannot start without database. Exiting.');
    process.exit(1);
  }

  server.listen(PORT, () => {
    console.log(`[Server] WorkerBook backend running on port ${PORT}`);
  });
}

// ── Mongoose connection event logging ──────────────────────────────────
mongoose.connection.on('disconnected', () => {
  console.warn('[DB] MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('[DB] MongoDB reconnected');
});

mongoose.connection.on('error', (err) => {
  console.error(`[DB] MongoDB driver error: ${err.message}`);
});

// ── Graceful shutdown ─────────────────────────────────────────────────
async function shutdown(signal) {
  console.log(`\n[Server] ${signal} received. Shutting down gracefully...`);
  server.close(() => {
    console.log('[Server] HTTP server closed');
  });
  try {
    await mongoose.connection.close();
    console.log('[DB] MongoDB connection closed');
  } catch (err) {
    console.error('[DB] Error closing MongoDB connection:', err.message);
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
