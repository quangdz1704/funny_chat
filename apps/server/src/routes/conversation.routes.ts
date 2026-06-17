import type { FastifyInstance } from 'fastify';
import {
  addMembersSchema,
  createDirectConversationSchema,
  createGroupConversationSchema,
  objectIdSchema,
  updateConversationSchema,
} from '@funny-chat/shared';
import { requireAuth } from '../middleware/auth.js';
import {
  addMembers,
  createDirectConversation,
  createGroupConversation,
  listConversations,
  removeMember,
  summarizeConversation,
  updateConversation,
} from '../services/conversation.service.js';

export async function conversationRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);

  app.get('/conversations', async (request) => {
    return { data: await listConversations(String(request.user._id)) };
  });

  app.post('/conversations/direct', async (request) => {
    const input = createDirectConversationSchema.parse(request.body);
    return { conversation: await createDirectConversation(String(request.user._id), input.userId) };
  });

  app.post('/conversations/group', async (request) => {
    const input = createGroupConversationSchema.parse(request.body);
    return { conversation: await createGroupConversation(String(request.user._id), input) };
  });

  app.get('/conversations/:id', async (request) => {
    const { id } = request.params as { id: string };
    return { conversation: await summarizeConversation(objectIdSchema.parse(id), String(request.user._id)) };
  });

  app.patch('/conversations/:id', async (request) => {
    const { id } = request.params as { id: string };
    return { conversation: await updateConversation(String(request.user._id), objectIdSchema.parse(id), updateConversationSchema.parse(request.body)) };
  });

  app.post('/conversations/:id/members', async (request) => {
    const { id } = request.params as { id: string };
    return { conversation: await addMembers(String(request.user._id), objectIdSchema.parse(id), addMembersSchema.parse(request.body).memberIds) };
  });

  app.delete('/conversations/:id/members/:userId', async (request, reply) => {
    const { id, userId } = request.params as { id: string; userId: string };
    await removeMember(String(request.user._id), objectIdSchema.parse(id), objectIdSchema.parse(userId));
    return reply.status(204).send();
  });
}
