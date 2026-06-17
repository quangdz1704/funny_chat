import type { FastifyRequest } from 'fastify';
import { verifyAccessToken } from '../services/auth.service.js';
import { unauthorized } from '../utils/errors.js';

declare module 'fastify' {
  interface FastifyRequest {
    user: Awaited<ReturnType<typeof verifyAccessToken>>;
  }
}

export async function requireAuth(request: FastifyRequest) {
  const header = request.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : undefined;
  if (!token) throw unauthorized();
  request.user = await verifyAccessToken(token);
}
