'use client';

import { useEffect, useRef } from 'react';
import io, { Socket } from 'socket.io-client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'react-hot-toast';

let globalSocket: Socket | null = null;
let lastToastMessage = '';
let lastToastTime = 0;

export const useSocket = () => {
  const { user, isAuthenticated } = useAuth();
  const activeUserRef = useRef<number | string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      if (globalSocket) {
        globalSocket.disconnect();
        globalSocket = null;
      }
      return;
    }

    if (!globalSocket) {
      globalSocket = io({
        path: '/api/socket',
        addTrailingSlash: false,
      });

      globalSocket.on('connect', () => {
        console.log('✅ Real-time Connected:', globalSocket?.id);
        if (activeUserRef.current) {
          globalSocket?.emit('join-user', activeUserRef.current);
        }
      });

      globalSocket.on('connect_error', (error) => {
        console.warn('Real-time notifications unavailable:', error.message);
      });
    }

    if (user?.id) {
      activeUserRef.current = user.id;
      if (globalSocket.connected) {
        globalSocket.emit('join-user', user.id);
      }
    }

    const handleNotification = (data: { message: string }) => {
      const now = Date.now();
      // Deduplicate notifications received within 2 seconds
      if (data.message === lastToastMessage && now - lastToastTime < 2000) {
        return;
      }
      lastToastMessage = data.message;
      lastToastTime = now;

      toast.success(data.message, {
        duration: 5000,
        position: 'top-right',
        className:
          'border border-emerald-500 bg-white text-zinc-900 font-medium rounded-lg shadow-md',
      });
    };

    globalSocket.off('notification', handleNotification);
    globalSocket.on('notification', handleNotification);

    return () => {
      globalSocket?.off('notification', handleNotification);
    };
  }, [user, isAuthenticated]);

  return globalSocket;
};
