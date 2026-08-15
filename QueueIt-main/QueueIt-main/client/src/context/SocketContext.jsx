import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { soundEngine } from '../utils/audioAlert.js';
import { useAuth } from './AuthContext.jsx';
import confetti from 'canvas-confetti';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const { activeTicket, setActiveTicket } = useAuth();

  const addToast = useCallback((toast) => {
    const id = Date.now() + Math.random().toString();
    const newToast = { id, ...toast };
    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, toast.duration || 6000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const socketInstance = io(window.location.origin, {
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    socketInstance.on('connect', () => {
      console.log('⚡ Connected to QueueIt Real-Time Socket Server');
      setIsConnected(true);
      if (activeTicket && activeTicket.queueId) {
        socketInstance.emit('join_queue_room', activeTicket.queueId);
      }
    });

    socketInstance.on('disconnect', () => {
      console.log('🔌 Disconnected from Real-Time Socket Server');
      setIsConnected(false);
    });

    // Handle token serving broadcast
    socketInstance.on('token:serving', (data) => {
      console.log('📢 Token Serving Event:', data);
      
      // Check if this is the active user's turn
      const isMyTurn = activeTicket && (
        activeTicket.tokenNumber === data.tokenNumber ||
        activeTicket.displayToken === data.displayToken
      );

      if (isMyTurn) {
        soundEngine.playChime('turn');
        soundEngine.speak(`Attention ${data.userName || ''}! It is now your turn for ${data.queueName}. Please proceed to the counter.`);
        
        // Trigger celebratory confetti burst
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 }
        });

        addToast({
          type: 'success',
          title: "🎉 It's Your Turn!",
          message: `Token ${data.displayToken} is now being served at ${data.queueName}!`,
          duration: 10000
        });

        // Update active ticket state
        setActiveTicket((prev) => prev ? { ...prev, status: 'serving', position: 0, estimatedWaitSeconds: 0 } : null);
      } else {
        // Admin or other listener audio announcement
        soundEngine.speak(`Now serving token ${data.displayToken} at ${data.queueName}`);
        addToast({
          type: 'info',
          title: `Now Serving: ${data.displayToken}`,
          message: `${data.queueName} is now serving token ${data.displayToken}`,
          duration: 4000
        });
      }
    });

    // Handle Top 3 proximity alert
    socketInstance.on('user:turn_approaching', (data) => {
      const isMe = activeTicket && activeTicket.tokenNumber === data.tokenNumber;
      if (isMe) {
        soundEngine.playChime('alert');
        addToast({
          type: 'warning',
          title: `⚠️ Almost Your Turn!`,
          message: `You are #${data.position} in line for ${data.queueName}. Please stay near the service counter!`,
          duration: 8000
        });
      }
    });

    // Handle skipped token
    socketInstance.on('token:skipped', (data) => {
      const isMe = activeTicket && activeTicket.displayToken === data.displayToken;
      if (isMe) {
        addToast({
          type: 'danger',
          title: 'Token Skipped',
          message: `Your token ${data.displayToken} was skipped by the venue manager.`,
          duration: 8000
        });
        setActiveTicket((prev) => prev ? { ...prev, status: 'skipped' } : null);
      }
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [addToast, activeTicket?.tokenNumber, activeTicket?.displayToken, setActiveTicket]);

  const joinQueueRoom = useCallback((queueId) => {
    if (socket && queueId) {
      socket.emit('join_queue_room', queueId);
    }
  }, [socket]);

  const leaveQueueRoom = useCallback((queueId) => {
    if (socket && queueId) {
      socket.emit('leave_queue_room', queueId);
    }
  }, [socket]);

  const joinVenueRoom = useCallback((venueId) => {
    if (socket && venueId) {
      socket.emit('join_venue_room', venueId);
    }
  }, [socket]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        toasts,
        addToast,
        removeToast,
        joinQueueRoom,
        leaveQueueRoom,
        joinVenueRoom
      }}
    >
      {children}

      {/* Render Floating Real-Time Toast Notifications */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-item ${
              t.type === 'success'
                ? 'border-emerald-500/60 bg-emerald-950/90 text-emerald-100'
                : t.type === 'warning'
                ? 'border-amber-500/60 bg-amber-950/90 text-amber-100'
                : t.type === 'danger'
                ? 'border-red-500/60 bg-red-950/90 text-red-100'
                : 'border-indigo-500/60 bg-slate-900/95 text-slate-100'
            }`}
            onClick={() => removeToast(t.id)}
          >
            <div className="flex-1">
              <div className="font-bold text-sm">{t.title}</div>
              <div className="text-xs opacity-90">{t.message}</div>
            </div>
            <button className="text-xs opacity-60 hover:opacity-100 p-1">✕</button>
          </div>
        ))}
      </div>
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
