import type { FastifyReply } from 'fastify';
import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof ZodError) {
    return reply.status(422).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload',
        details: error.flatten(),
      },
    });
  }

  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: { code: error.code, message: error.message, details: error.details },
    });
  }

  reply.log.error(error);
  return reply.status(500).send({
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'Something went wrong' },
  });
}

export const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Authentication required');
export const forbidden = () => new AppError(403, 'FORBIDDEN', 'You are not allowed to access this resource');
export const notFound = (name = 'Resource') => new AppError(404, 'NOT_FOUND', `${name} not found`);
