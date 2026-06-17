import { z } from 'zod';
import {
  CONVERSATION_TYPES,
  DEFAULT_PAGE_LIMIT,
  MAX_PAGE_LIMIT,
  MEMBER_ROLES,
  MESSAGE_MAX_LENGTH,
  THEMES,
  USER_STATUSES,
} from './constants.js';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ObjectId');
export const emailSchema = z.string().email().max(254).transform((value) => value.toLowerCase());
export const passwordSchema = z.string().min(8).max(128);
export const themeSchema = z.enum(THEMES);
export const userStatusSchema = z.enum(USER_STATUSES);
export const conversationTypeSchema = z.enum(CONVERSATION_TYPES);
export const memberRoleSchema = z.enum(MEMBER_ROLES);

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(2).max(48),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20),
});

export const googleAuthSchema = z.object({
  idToken: z.string().min(20),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(48).optional(),
  bio: z.string().trim().max(160).optional(),
  avatarUrl: z.string().url().or(z.string().startsWith('emoji:')).optional(),
  theme: themeSchema.optional(),
  status: userStatusSchema.optional(),
});

export const createDirectConversationSchema = z.object({
  userId: objectIdSchema,
});

export const createGroupConversationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  avatarUrl: z.string().url().or(z.string().startsWith('emoji:')).optional(),
  memberIds: z.array(objectIdSchema).min(1).max(99),
});

export const updateConversationSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  avatarUrl: z.string().url().or(z.string().startsWith('emoji:')).nullable().optional(),
  isPinned: z.boolean().optional(),
});

export const addMembersSchema = z.object({
  memberIds: z.array(objectIdSchema).min(1).max(50),
});

export const cursorPaginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).default(DEFAULT_PAGE_LIMIT),
});

export const searchSchema = z.object({
  q: z.string().trim().min(1).max(80),
});

export const sendMessageSchema = z.object({
  conversationId: objectIdSchema,
  content: z.string().trim().min(1).max(MESSAGE_MAX_LENGTH),
  tempId: z.string().min(4).max(80),
  replyToId: objectIdSchema.optional(),
  clientCreatedAt: z.string().datetime().optional(),
});

export const editMessageSchema = z.object({
  messageId: objectIdSchema,
  conversationId: objectIdSchema,
  content: z.string().trim().min(1).max(MESSAGE_MAX_LENGTH),
});

export const deleteMessageSchema = z.object({
  messageId: objectIdSchema,
  conversationId: objectIdSchema,
});

export const seenMessageSchema = z.object({
  conversationId: objectIdSchema,
  messageId: objectIdSchema,
});

export const typingSchema = z.object({
  conversationId: objectIdSchema,
});

export const joinConversationSchema = z.object({
  conversationId: objectIdSchema,
});

export const reactionSchema = z.object({
  conversationId: objectIdSchema,
  messageId: objectIdSchema,
  emoji: z.string().emoji().max(8),
});
