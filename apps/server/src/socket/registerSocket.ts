import { createAdapter } from '@socket.io/redis-adapter';
import { Redis } from 'ioredis';
import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import {
  conversationRoom,
  conversationRoom as roomForConversation,
  deleteMessageSchema,
  editMessageSchema,
  joinConversationSchema,
  reactionSchema,
  seenMessageSchema,
  sendMessageSchema,
  typingSchema,
  userRoom,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '@funny-chat/shared';
import { env } from '../config/env.js';
import { assertMember, listMemberUserIds, summarizeConversation } from '../services/conversation.service.js';
import { verifyAccessToken } from '../services/auth.service.js';
import { createMessage, deleteMessage, editMessage, markSeen, setReaction } from '../services/message.service.js';
import { markSocketConnected, markSocketDisconnected } from '../services/presence.service.js';

type InterServerEvents = Record<string, never>;
type SocketData = { userId: string };

export async function registerSocket(httpServer: HttpServer) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
    cors: { origin: env.WEB_ORIGIN, credentials: true },
    transports: ['websocket', 'polling'],
  });

  if (env.REDIS_URL) {
    const pubClient = new Redis(env.REDIS_URL);
    const subClient = pubClient.duplicate();
    io.adapter(createAdapter(pubClient, subClient));
  }

  io.use(async (socket, next) => {
    try {
      const raw = socket.handshake.auth.token ?? socket.handshake.headers.authorization;
      const token = typeof raw === 'string' && raw.startsWith('Bearer ') ? raw.slice(7) : String(raw ?? '');
      const user = await verifyAccessToken(token);
      socket.data.userId = String(user._id);
      next();
    } catch (error) {
      next(error instanceof Error ? error : new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.data.userId;
    await socket.join(userRoom(userId));
    await markSocketConnected(userId, socket.id);
    socket.broadcast.emit('presence:update', { userId, status: 'online' });

    socket.on('conversation:join', async (payload, ack) => {
      try {
        const { conversationId } = joinConversationSchema.parse(payload);
        await assertMember(conversationId, userId);
        await socket.join(conversationRoom(conversationId));
        ack?.({ ok: true });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : 'Join failed' });
      }
    });

    socket.on('conversation:leave', async (payload, ack) => {
      const { conversationId } = joinConversationSchema.parse(payload);
      await socket.leave(conversationRoom(conversationId));
      ack?.({ ok: true });
    });

    socket.on('message:send', async (payload, ack) => {
      try {
        const input = sendMessageSchema.parse(payload);
        const message = await createMessage(userId, input);
        io.to(roomForConversation(input.conversationId)).emit('message:new', { message });
        const memberIds = await listMemberUserIds(input.conversationId);
        await Promise.all(
          memberIds.map(async (memberId) => {
            const conversation = await summarizeConversation(input.conversationId, memberId);
            io.to(userRoom(memberId)).emit('conversation:update', { conversation });
            if (memberId !== userId) {
              io.to(userRoom(memberId)).emit('notification:new', {
                id: message.id,
                conversationId: input.conversationId,
                message: message.content,
                createdAt: message.createdAt,
              });
            }
          }),
        );
        ack?.({ ok: true, message });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : 'Send failed' });
      }
    });

    socket.on('message:edit', async (payload, ack) => {
      try {
        const input = editMessageSchema.parse(payload);
        const message = await editMessage(userId, input);
        io.to(conversationRoom(input.conversationId)).emit('message:updated', { message });
        ack?.({ ok: true, message });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : 'Edit failed' });
      }
    });

    socket.on('message:delete', async (payload, ack) => {
      try {
        const input = deleteMessageSchema.parse(payload);
        const deleted = await deleteMessage(userId, input);
        io.to(conversationRoom(input.conversationId)).emit('message:deleted', deleted);
        ack?.({ ok: true, messageId: input.messageId, conversationId: input.conversationId });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : 'Delete failed' });
      }
    });

    socket.on('message:seen', async (payload, ack) => {
      try {
        const input = seenMessageSchema.parse(payload);
        const receipt = await markSeen(userId, input.conversationId, input.messageId);
        io.to(conversationRoom(input.conversationId)).emit('message:seen:update', { receipt });
        const conversation = await summarizeConversation(input.conversationId, userId);
        io.to(userRoom(userId)).emit('conversation:update', { conversation });
        ack?.({ ok: true, receipt });
      } catch (error) {
        ack?.({ ok: false, error: error instanceof Error ? error.message : 'Seen failed' });
      }
    });

    socket.on('typing:start', async (payload) => {
      const { conversationId } = typingSchema.parse(payload);
      await assertMember(conversationId, userId);
      socket.to(conversationRoom(conversationId)).emit('typing:update', { conversationId, userId, isTyping: true });
    });

    socket.on('typing:stop', async (payload) => {
      const { conversationId } = typingSchema.parse(payload);
      socket.to(conversationRoom(conversationId)).emit('typing:update', { conversationId, userId, isTyping: false });
    });

    socket.on('reaction:add', async (payload, ack) => {
      const input = reactionSchema.parse(payload);
      const reactions = await setReaction(userId, input, true);
      io.to(conversationRoom(input.conversationId)).emit('reaction:update', { ...input, reactions });
      ack?.({ ok: true, reactions });
    });

    socket.on('reaction:remove', async (payload, ack) => {
      const input = reactionSchema.parse(payload);
      const reactions = await setReaction(userId, input, false);
      io.to(conversationRoom(input.conversationId)).emit('reaction:update', { ...input, reactions });
      ack?.({ ok: true, reactions });
    });

    socket.on('disconnect', async () => {
      const remaining = await markSocketDisconnected(userId, socket.id);
      if (remaining === 0) {
        socket.broadcast.emit('presence:update', { userId, status: 'offline', lastSeenAt: new Date().toISOString() });
      }
    });
  });

  return io;
}
