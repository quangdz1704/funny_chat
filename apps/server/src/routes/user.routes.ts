import type { FastifyInstance } from 'fastify';
import { objectIdSchema, searchSchema, updateProfileSchema } from '@funny-chat/shared';
import { requireAuth } from '../middleware/auth.js';
import { UserModel } from '../models/User.js';
import { notFound } from '../utils/errors.js';
import { serializeUser } from '../services/serializers.js';

export async function userRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);

  app.get('/users/search', async (request) => {
    const { q } = searchSchema.parse(request.query);
    const users = await UserModel.find({
      _id: { $ne: request.user._id },
      $or: [
        { displayName: new RegExp(q, 'i') },
        { username: new RegExp(q, 'i') },
        { email: new RegExp(q, 'i') },
      ],
    }).limit(20);
    return { data: users.map(serializeUser) };
  });

  app.get('/users/:id', async (request) => {
    const { id } = request.params as { id: string };
    const user = await UserModel.findById(objectIdSchema.parse(id));
    if (!user) throw notFound('User');
    return { user: serializeUser(user) };
  });

  app.patch('/users/me', async (request) => {
    const input = updateProfileSchema.parse(request.body);
    const user = await UserModel.findByIdAndUpdate(request.user._id, { $set: input }, { new: true });
    if (!user) throw notFound('User');
    return { user: serializeUser(user) };
  });
}
