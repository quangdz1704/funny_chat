import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { UserModel } from '../models/User.js';
import { RefreshTokenModel } from '../models/RefreshToken.js';
import { AppError, unauthorized } from '../utils/errors.js';
import { toUsername } from '../utils/sanitize.js';
import { serializeUser } from './serializers.js';

type JwtPayload = { sub: string };

function signAccessToken(userId: string) {
  return jwt.sign({ sub: userId }, env.JWT_ACCESS_SECRET, { expiresIn: env.ACCESS_TOKEN_TTL as SignOptions['expiresIn'] });
}

function signRefreshToken(userId: string) {
  return jwt.sign({ sub: userId, jti: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d`,
  });
}

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function persistRefreshToken(userId: string, refreshToken: string) {
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  await RefreshTokenModel.create({ userId, tokenHash: hashToken(refreshToken), expiresAt });
}

async function uniqueUsername(displayName: string) {
  const base = toUsername(displayName) || 'funny-friend';
  let candidate = base;
  let i = 0;
  while (await UserModel.exists({ username: candidate })) {
    i += 1;
    candidate = `${base}-${i}`;
  }
  return candidate;
}

export async function issueTokens(userId: string) {
  const accessToken = signAccessToken(userId);
  const refreshToken = signRefreshToken(userId);
  await persistRefreshToken(userId, refreshToken);
  return { accessToken, refreshToken };
}

export async function registerUser(input: { email: string; password: string; displayName: string }) {
  const exists = await UserModel.exists({ email: input.email });
  if (exists) throw new AppError(409, 'EMAIL_TAKEN', 'Email is already registered');
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await UserModel.create({
    email: input.email,
    passwordHash,
    displayName: input.displayName,
    username: await uniqueUsername(input.displayName),
    avatarUrl: `emoji:${['🙂', '😎', '🥳', '🌈', '✨'][Math.floor(Math.random() * 5)]}`,
  });
  return { user: serializeUser(user), tokens: await issueTokens(String(user._id)) };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await UserModel.findOne({ email: input.email });
  if (!user?.passwordHash) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  return { user: serializeUser(user), tokens: await issueTokens(String(user._id)) };
}

export async function refreshTokens(refreshToken: string) {
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as JwtPayload;
    const stored = await RefreshTokenModel.findOne({ tokenHash: hashToken(refreshToken), revokedAt: null });
    if (!stored || stored.expiresAt < new Date()) throw unauthorized();
    stored.revokedAt = new Date();
    await stored.save();
    const user = await UserModel.findById(payload.sub);
    if (!user) throw unauthorized();
    return { user: serializeUser(user), tokens: await issueTokens(String(user._id)) };
  } catch {
    throw unauthorized();
  }
}

export async function logout(refreshToken: string) {
  await RefreshTokenModel.updateOne({ tokenHash: hashToken(refreshToken) }, { revokedAt: new Date() });
}

export async function verifyAccessToken(token: string) {
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    const user = await UserModel.findById(payload.sub);
    if (!user) throw unauthorized();
    return user;
  } catch {
    throw unauthorized();
  }
}

export async function loginWithGooglePlaceholder(idToken: string) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(501, 'GOOGLE_OAUTH_NOT_CONFIGURED', 'Set GOOGLE_CLIENT_ID to enable Google OAuth');
  }
  if (!idToken) throw unauthorized();
  throw new AppError(501, 'GOOGLE_OAUTH_TODO', 'Wire Google token verification for production OAuth');
}
