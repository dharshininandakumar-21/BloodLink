import React, { createContext, useContext, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isLoggedIn } = useAuth();
  const socketRef = useRef(null);

  useEffect(() => {
    if (isLoggedIn && token) {
      socketRef.current = connectSocket(token);
    } else {
      disconnectSocket();
      socketRef.current = null;
    }
    return () => { disconnectSocket(); };
  }, [isLoggedIn, token]);

  const on   = (event, cb)   => getSocket()?.on(event, cb);
  const off  = (event, cb)   => getSocket()?.off(event, cb);
  const emit = (event, data) => getSocket()?.emit(event, data);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, on, off, emit }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be inside SocketProvider');
  return ctx;
};
