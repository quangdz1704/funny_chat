import type { FastifyInstance } from 'fastify';
import { googleAuthSchema, loginSchema, refreshSchema, registerSchema } from '@funny-chat/shared';
import { requireAuth } from '../middleware/auth.js';
import { loginUser, loginWithGooglePlaceholder, logout, refreshTokens, registerUser } from '../services/auth.service.js';
import { serializeUser } from '../services/serializers.js';

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', { config: { rateLimit: { max: 8, timeWindow: '1 minute' } } }, async (request) => {
    return registerUser(registerSchema.parse(request.body));
  });

  app.post('/auth/login', { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }, async (request) => {
    return loginUser(loginSchema.parse(request.body));
  });

  app.post('/auth/google', async (request) => {
    return loginWithGooglePlaceholder(googleAuthSchema.parse(request.body).idToken);
  });

  app.post('/auth/refresh', async (request) => {
    return refreshTokens(refreshSchema.parse(request.body).refreshToken);
  });

  app.post('/auth/logout', async (request, reply) => {
    await logout(refreshSchema.parse(request.body).refreshToken);
    return reply.status(204).send();
  });

  app.get('/auth/me', { preHandler: requireAuth }, async (request) => {
    return { user: serializeUser(request.user) };
  });
}
