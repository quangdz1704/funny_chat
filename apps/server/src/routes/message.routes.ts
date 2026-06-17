import type { FastifyInstance } from 'fastify';
import { cursorPaginationSchema, objectIdSchema, searchSchema } from '@funny-chat/shared';
import { requireAuth } from '../middleware/auth.js';
import { listMessages, markSeen, searchMessages } from '../services/message.service.js';

export async function messageRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);

  app.get('/conversations/:id/messages', async (request) => {
    const { id } = request.params as { id: string };
    const query = cursorPaginationSchema.parse(request.query);
    return listMessages(String(request.user._id), objectIdSchema.parse(id), query);
  });

  app.post('/conversations/:id/read', async (request) => {
    const { id } = request.params as { id: string };
    const body = objectIdSchema.parse((request.body as { messageId?: string }).messageId);
    return { receipt: await markSeen(String(request.user._id), objectIdSchema.parse(id), body) };
  });

  app.get('/messages/search', async (request) => {
    const { q } = searchSchema.parse(request.query);
    return { data: await searchMessages(String(request.user._id), q) };
  });
}
