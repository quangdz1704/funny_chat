import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import sensible from '@fastify/sensible';
import cookie from '@fastify/cookie';
import { env } from './config/env.js';
import { sendError } from './utils/errors.js';
import { authRoutes } from './routes/auth.routes.js';
import { conversationRoutes } from './routes/conversation.routes.js';
import { messageRoutes } from './routes/message.routes.js';
import { userRoutes } from './routes/user.routes.js';

export function buildApp() {
  const app = Fastify({ logger: true });
  app.register(helmet);
  app.register(cookie);
  app.register(cors, { origin: env.WEB_ORIGIN, credentials: true });
  app.register(rateLimit, { max: 120, timeWindow: '1 minute' });
  app.register(sensible);

  app.get('/health', async () => ({ ok: true, service: 'funny-chat-3d-server' }));
  app.register(authRoutes, { prefix: '/api' });
  app.register(conversationRoutes, { prefix: '/api' });
  app.register(messageRoutes, { prefix: '/api' });
  app.register(userRoutes, { prefix: '/api' });
  app.setErrorHandler((error, _request, reply) => sendError(reply, error));
  return app;
}
