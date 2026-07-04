const jwt = require('jsonwebtoken');
const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');

const initSocket = (io) => {
  // ── Authenticate every socket connection using JWT ──
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));
      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🟢 Socket connected: ${socket.user.name} [${socket.user.role}]`);

    // Join personal notification room
    socket.join(`user_${socket.userId}`);

    // ── Donor: Join a request room to send location updates ──
    socket.on('join_request_room', ({ requestId }) => {
      socket.join(`request_${requestId}`);
      console.log(`📍 ${socket.user.name} joined request room: ${requestId}`);
    });

    // ── Requester: Watch a specific request for live updates ──
    socket.on('watch_request', ({ requestId }) => {
      socket.join(`request_${requestId}`);
      console.log(`👁️ ${socket.user.name} watching request: ${requestId}`);
    });

    // ── Donor sends live GPS location ──
    socket.on('update_location', async ({ requestId, lat, lng }) => {
      try {
        const coords = [parseFloat(lng), parseFloat(lat)];

        // Persist latest location in DB
        await BloodRequest.findByIdAndUpdate(requestId, {
          donorLocation: { coordinates: coords, updatedAt: new Date() },
        });

        // Broadcast to everyone watching this request (requester + other donors)
        socket.to(`request_${requestId}`).emit('donor_location_changed', {
          requestId,
          lat: parseFloat(lat),
          lng: parseFloat(lng),
          updatedAt: new Date(),
        });
      } catch (err) {
        console.error('Location update error:', err.message);
      }
    });

    // ── Donor updates status (going / arrived / completed) ──
    socket.on('update_status', async ({ requestId, status }) => {
      try {
        const validStatuses = ['donor_going', 'donor_arrived', 'completed'];
        if (!validStatuses.includes(status)) return;

        const request = await BloodRequest.findById(requestId);
        if (!request) return;

        request.status = status;
        if (status === 'completed') request.completedAt = new Date();
        await request.save();

        // Notify all parties in the room
        io.to(`request_${requestId}`).emit('status_changed', { requestId, status });
        io.to(`user_${request.requester}`).emit('request_status_updated', { requestId, status });

        console.log(`📢 Request ${requestId} → ${status}`);
      } catch (err) {
        console.error('Status update error:', err.message);
      }
    });

    // ── Donor declines a request ──
    socket.on('decline_request', async ({ requestId }) => {
      try {
        const request = await BloodRequest.findById(requestId);
        if (!request) return;

        const note = request.notifiedDonors.find(
          (n) => n.donor.toString() === socket.userId
        );
        if (note) note.response = 'declined';
        await request.save();

        console.log(`❌ ${socket.user.name} declined request ${requestId}`);
      } catch (err) {
        console.error('Decline error:', err.message);
      }
    });

    // ── In-app message between donor & requester ──
    socket.on('send_message', ({ requestId, message }) => {
      io.to(`request_${requestId}`).emit('receive_message', {
        senderId: socket.userId,
        senderName: socket.user.name,
        message,
        time: new Date(),
      });
    });

    socket.on('disconnect', () => {
      console.log(`🔴 Socket disconnected: ${socket.user.name}`);
    });
  });
};

module.exports = initSocket;
