import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { UserModel } from '../models/User.js';

const memorySockets = new Map<string, Set<string>>();
let redis: Redis | undefined;

export function getRedis() {
  if (!env.REDIS_URL) return undefined;
  redis ??= new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 });
  return redis;
}

export async function markSocketConnected(userId: string, socketId: string) {
  const client = getRedis();
  if (client) {
    if (client.status === 'wait') await client.connect().catch(() => undefined);
    await client.sadd(`presence:${userId}:sockets`, socketId).catch(() => undefined);
    await client.expire(`presence:${userId}:sockets`, 60 * 60).catch(() => undefined);
  } else {
    const sockets = memorySockets.get(userId) ?? new Set<string>();
    sockets.add(socketId);
    memorySockets.set(userId, sockets);
  }
  await UserModel.updateOne({ _id: userId }, { status: 'online' });
}

export async function markSocketDisconnected(userId: string, socketId: string) {
  const client = getRedis();
  let remaining = 0;
  if (client) {
    await client.srem(`presence:${userId}:sockets`, socketId).catch(() => undefined);
    remaining = await client.scard(`presence:${userId}:sockets`).catch(() => 0);
  } else {
    const sockets = memorySockets.get(userId);
    sockets?.delete(socketId);
    remaining = sockets?.size ?? 0;
    if (!remaining) memorySockets.delete(userId);
  }
  if (remaining === 0) {
    await UserModel.updateOne({ _id: userId }, { status: 'offline', lastSeenAt: new Date() });
  }
  return remaining;
}
