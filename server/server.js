const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');
const initSocket = require('./socket/index');

// ── Connect to MongoDB ──
connectDB();

const app = express();

// ── Middleware ──
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ──
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/users',     require('./routes/users'));
app.use('/api/requests',  require('./routes/requests'));
app.use('/api/donations', require('./routes/donations'));

// Public donor search route (no auth)
app.get('/api/donors', async (req, res) => {
  try {
    const User = require('./models/User');
    const { bloodGroup, city, available } = req.query;
    const query = { role: 'donor' };
    if (bloodGroup) query.bloodGroup = bloodGroup;
    if (city) query['location.city'] = new RegExp(city, 'i');
    if (available !== undefined) query.isAvailable = available === 'true';
    const donors = await User.find(query)
      .select('-password -email')
      .sort({ isAvailable: -1, rating: -1 });
    res.json({ success: true, count: donors.length, donors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Health check
app.get('/api/health', (req, res) =>
  res.json({ success: true, message: '🩸 BloodLink API running', time: new Date() })
);

// 404 fallback
app.use('*', (req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` })
);

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server error' });
});

// ── Create HTTP + Socket.io server ──
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:3000', methods: ['GET', 'POST'] },
});

// Make io accessible inside route handlers
app.set('io', io);

// Initialize socket events
initSocket(io);

// ── Start ──
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running → http://localhost:${PORT}`);
  console.log(`📡 Socket.io ready`);
});

process.on('unhandledRejection', (err) => {
  console.error(`Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});
