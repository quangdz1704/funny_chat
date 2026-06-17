import type { z } from 'zod';
import type {
  addMembersSchema,
  createDirectConversationSchema,
  createGroupConversationSchema,
  editMessageSchema,
  loginSchema,
  reactionSchema,
  registerSchema,
  sendMessageSchema,
  themeSchema,
  updateConversationSchema,
  updateProfileSchema,
} from './schemas.js';

export type ThemeName = z.infer<typeof themeSchema>;
export type UserStatus = 'online' | 'offline' | 'away';
export type ConversationType = 'direct' | 'group';
export type MemberRole = 'owner' | 'admin' | 'member';

export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
  username: string;
  bio?: string;
  avatarUrl: string;
  theme: ThemeName;
  status: UserStatus;
  lastSeenAt?: string;
  createdAt: string;
};

export type ConversationSummary = {
  id: string;
  type: ConversationType;
  name?: string;
  avatarUrl?: string;
  memberCount: number;
  lastMessage?: MessagePreview;
  lastMessageAt?: string;
  unreadCount: number;
  isPinned: boolean;
  members: PublicUser[];
  createdBy: string;
  updatedAt: string;
};

export type MessagePreview = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
  deletedAt?: string;
};

export type ReactionSummary = {
  emoji: string;
  count: number;
  userIds: string[];
};

export type ChatMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  sender?: PublicUser;
  type: 'text' | 'image' | 'file';
  content: string;
  replyTo?: MessagePreview;
  editedAt?: string;
  deletedAt?: string;
  reactions: ReactionSummary[];
  tempId?: string;
  createdAt: string;
  updatedAt: string;
  pending?: boolean;
};

export type ReadReceipt = {
  conversationId: string;
  messageId: string;
  userId: string;
  readAt: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResponse = {
  user: PublicUser;
  tokens: AuthTokens;
};

export type Paginated<T> = {
  data: T[];
  nextCursor?: string;
};

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateDirectConversationInput = z.infer<typeof createDirectConversationSchema>;
export type CreateGroupConversationInput = z.infer<typeof createGroupConversationSchema>;
export type UpdateConversationInput = z.infer<typeof updateConversationSchema>;
export type AddMembersInput = z.infer<typeof addMembersSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type EditMessageInput = z.infer<typeof editMessageSchema>;
export type ReactionInput = z.infer<typeof reactionSchema>;

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};
