import { io } from 'socket.io-client';

let socket = null;

export const connectSocket = (token) => {
  if (socket?.connected) return socket;

  socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => console.log('🟢 Socket connected:', socket.id));
  socket.on('disconnect', (reason) => console.log('🔴 Socket disconnected:', reason));
  socket.on('connect_error', (err) => console.error('Socket error:', err.message));

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

// ── Emit helpers ──
export const joinRequestRoom  = (requestId) => socket?.emit('join_request_room', { requestId });
export const watchRequest     = (requestId) => socket?.emit('watch_request', { requestId });
export const sendLocation     = (requestId, lat, lng) => socket?.emit('update_location', { requestId, lat, lng });
export const sendStatusUpdate = (requestId, status)   => socket?.emit('update_status', { requestId, status });
export const declineRequest   = (requestId) => socket?.emit('decline_request', { requestId });
export const sendMessage      = (requestId, message)  => socket?.emit('send_message', { requestId, message });
