import { Server as NetServer } from 'http';
import { NextApiRequest, NextApiResponse } from 'next';
import type { Socket as NetSocket } from 'net';
import { timingSafeEqual } from 'crypto';
import jwt from 'jsonwebtoken';
import { Server as ServerIO, type Socket } from 'socket.io';
import Redis from 'ioredis';
import { ADMIN_TOKEN, AUTH_TOKEN, getJwtSecret, type JWTPayload } from '@/lib/auth/auth';
import { getSupportChat } from '@/lib/db/supportChat';

export const config = {
  api: {
    bodyParser: false,
  },
};

let redisSubscriber: Redis | null = null;

type NextApiResponseWithSocket = NextApiResponse & {
  socket: NetSocket & {
    server: NetServer & {
      io?: ServerIO;
    };
  };
};

type SocketAuthData = {
  user?: JWTPayload;
  admin?: JWTPayload;
  authorizedChats: Set<number>;
};

type ChatSocketPayload = {
  chatId?: number | string;
  chatToken?: string;
  senderType?: 'customer' | 'admin';
};

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};

  return cookieHeader.split(';').reduce<Record<string, string>>((acc, part) => {
    const [rawName, ...rest] = part.trim().split('=');
    if (!rawName || rest.length === 0) return acc;
    acc[rawName] = decodeURIComponent(rest.join('='));
    return acc;
  }, {});
}

function verifySocketToken(token?: string, admin = false): JWTPayload | undefined {
  if (!token) return undefined;

  try {
    const options = admin ? { issuer: 'toan-store', audience: 'admin' } : undefined;
    const decoded = jwt.verify(token, getJwtSecret(), options) as JWTPayload;
    if (!decoded.userId || typeof decoded.tv === 'undefined') return undefined;
    return decoded;
  } catch {
    return undefined;
  }
}

function safeTokenEquals(left?: string | null, right?: string | null): boolean {
  if (!left || !right) return false;

  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function readChatPayload(payload: number | string | ChatSocketPayload): {
  chatId: number;
  chatToken?: string;
} {
  const rawChatId = typeof payload === 'object' && payload !== null ? payload.chatId : payload;
  const chatId = Number(rawChatId);
  const chatToken = typeof payload === 'object' && payload !== null ? payload.chatToken : undefined;

  if (!Number.isInteger(chatId) || chatId <= 0) {
    return { chatId: 0, chatToken };
  }

  return { chatId, chatToken };
}

async function isAuthorizedForChat(
  socket: Socket,
  chatId: number,
  chatToken?: string
): Promise<boolean> {
  const data = socket.data.auth as SocketAuthData;
  if (!Number.isInteger(chatId) || chatId <= 0) return false;
  if (data.authorizedChats.has(chatId)) return true;

  const chat = await getSupportChat(chatId);
  if (!chat) return false;

  const isAdmin = Boolean(data.admin);
  const isOwner = Boolean(chat.user_id && data.user?.userId === Number(chat.user_id));
  const isGuest = safeTokenEquals(chatToken, chat.access_token);

  if (!isAdmin && !isOwner && !isGuest) {
    return false;
  }

  data.authorizedChats.add(chatId);
  return true;
}

function attachSocketAuth(socket: Socket) {
  const cookieMap = parseCookies(socket.handshake.headers.cookie);
  socket.data.auth = {
    user: verifySocketToken(cookieMap[AUTH_TOKEN]),
    admin: verifySocketToken(cookieMap[ADMIN_TOKEN], true),
    authorizedChats: new Set<number>(),
  } satisfies SocketAuthData;
}

const ioHandler = (_req: NextApiRequest, res: NextApiResponseWithSocket) => {
  if (!res.socket.server.io) {
    console.log('[SOCKET_INITIALIZATION] First use, starting socket.io...');
    const httpServer: NetServer = res.socket.server;
    const socketOrigin = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const io = new ServerIO(httpServer, {
      path: '/api/socket',
      addTrailingSlash: false,
      cors: {
        origin: socketOrigin,
        methods: ['GET', 'POST'],
      },
    });

    io.use((socket, next) => {
      attachSocketAuth(socket);
      next();
    });

    // 1. Setup Redis Subscriber for Cross-process communication
    if (!redisSubscriber) {
      const redisPort = parseInt(process.env.REDIS_PORT || '6379');
      const redisHost = process.env.REDIS_HOST || '127.0.0.1';
      redisSubscriber = new Redis({
        host: redisHost,
        port: redisPort,
        password: process.env.REDIS_PASSWORD || undefined,
      });

      redisSubscriber.subscribe(
        'live-notifications',
        'stock-updates',
        'support-messages',
        (err) => {
          if (err) console.error('[SOCKET_REDIS] Failed to subscribe:', err.message);
          else console.log('[SOCKET_REDIS] Subscribed to live channels.');
        }
      );

      redisSubscriber.on('message', (channel, message) => {
        try {
          const data = JSON.parse(message);
          if (channel === 'live-notifications') {
            // Emit to specific user room if userId is present, otherwise broadcast.
            if (data.userId) {
              io.to(`user:${data.userId}`).emit('notification', data);
            } else {
              io.emit('notification', data);
            }
          } else if (channel === 'stock-updates') {
            io.emit('stock-update', data);
          } else if (channel === 'support-messages') {
            if (data.chatId) {
              if (data.type === 'chat-status-updated') {
                io.to(`chat:${data.chatId}`).emit('chat-status-updated', data);
                io.to(`chat:${data.chatId}`).emit('chat-updated', data);
              }
              io.to(`chat:${data.chatId}`).emit('new-message', data);
            }
          }
        } catch (e) {
          console.error('[SOCKET_REDIS] Parse error:', e);
        }
      });
    }

    io.on('connection', (socket) => {
      console.log('[SOCKET] Client connected:', socket.id);

      // User room for targeted notifications.
      socket.on('join-user', (userId) => {
        const requestedUserId = Number(userId);
        const auth = socket.data.auth as SocketAuthData;
        if (!auth.user || requestedUserId !== Number(auth.user.userId)) {
          socket.emit('socket-error', { message: 'Unauthorized user room' });
          return;
        }

        socket.join(`user:${requestedUserId}`);
        console.log(`[SOCKET] User ${requestedUserId} joined their personal room.`);
      });

      socket.on('join-chat', async (payload: number | string | ChatSocketPayload) => {
        const handshakeToken =
          typeof socket.handshake.auth?.chatToken === 'string'
            ? socket.handshake.auth.chatToken
            : undefined;
        const { chatId, chatToken } = readChatPayload(payload);
        const authorized = await isAuthorizedForChat(socket, chatId, chatToken || handshakeToken);

        if (!authorized) {
          socket.emit('socket-error', { message: 'Unauthorized chat room' });
          return;
        }

        socket.join(`chat:${chatId}`);
        console.log(`[SOCKET] Socket ${socket.id} joined chat:${chatId}`);
      });

      socket.on('send-message', async (data: ChatSocketPayload & Record<string, unknown>) => {
        const { chatId } = readChatPayload(data);
        if (!(await isAuthorizedForChat(socket, chatId))) {
          socket.emit('socket-error', { message: 'Unauthorized chat message' });
          return;
        }

        socket.to(`chat:${chatId}`).emit('new-message', data);
      });

      socket.on('typing', async (data: ChatSocketPayload) => {
        const { chatId } = readChatPayload(data);
        if (!(await isAuthorizedForChat(socket, chatId))) return;

        socket.to(`chat:${chatId}`).emit('user-typing', {
          chatId,
          senderType: data.senderType,
        });
      });

      socket.on('stop-typing', async (data: ChatSocketPayload) => {
        const { chatId } = readChatPayload(data);
        if (!(await isAuthorizedForChat(socket, chatId))) return;

        socket.to(`chat:${chatId}`).emit('user-stop-typing', {
          chatId,
          senderType: data.senderType,
        });
      });

      socket.on('mark-read', async (payload: number | string | ChatSocketPayload) => {
        const { chatId } = readChatPayload(payload);
        if (!(await isAuthorizedForChat(socket, chatId))) return;

        socket.to(`chat:${chatId}`).emit('messages-read');
      });

      socket.on('disconnect', () => {
        console.log('[SOCKET] Client disconnected:', socket.id);
      });
    });

    res.socket.server.io = io;
  }
  res.end();
};

export default ioHandler;
