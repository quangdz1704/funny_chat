import type {
  ChatMessage,
  ConversationSummary,
  PublicUser,
  ReactionSummary,
  ReadReceipt,
} from './types.js';

export type ClientToServerEvents = {
  'conversation:join': (payload: { conversationId: string }, ack?: Ack) => void;
  'conversation:leave': (payload: { conversationId: string }, ack?: Ack) => void;
  'message:send': (
    payload: {
      conversationId: string;
      content: string;
      tempId: string;
      replyToId?: string;
      clientCreatedAt?: string;
    },
    ack?: Ack<{ message: ChatMessage }>,
  ) => void;
  'message:edit': (
    payload: { conversationId: string; messageId: string; content: string },
    ack?: Ack<{ message: ChatMessage }>,
  ) => void;
  'message:delete': (
    payload: { conversationId: string; messageId: string },
    ack?: Ack<{ messageId: string; conversationId: string }>,
  ) => void;
  'message:seen': (
    payload: { conversationId: string; messageId: string },
    ack?: Ack<{ receipt: ReadReceipt }>,
  ) => void;
  'typing:start': (payload: { conversationId: string }) => void;
  'typing:stop': (payload: { conversationId: string }) => void;
  'reaction:add': (
    payload: { conversationId: string; messageId: string; emoji: string },
    ack?: Ack<{ reactions: ReactionSummary[] }>,
  ) => void;
  'reaction:remove': (
    payload: { conversationId: string; messageId: string; emoji: string },
    ack?: Ack<{ reactions: ReactionSummary[] }>,
  ) => void;
};

export type ServerToClientEvents = {
  'message:new': (payload: { message: ChatMessage }) => void;
  'message:updated': (payload: { message: ChatMessage }) => void;
  'message:deleted': (payload: { conversationId: string; messageId: string; deletedAt: string }) => void;
  'message:seen:update': (payload: { receipt: ReadReceipt }) => void;
  'typing:update': (payload: { conversationId: string; userId: string; isTyping: boolean }) => void;
  'conversation:update': (payload: { conversation: ConversationSummary }) => void;
  'presence:update': (payload: { userId: string; status: PublicUser['status']; lastSeenAt?: string }) => void;
  'reaction:update': (payload: { conversationId: string; messageId: string; reactions: ReactionSummary[] }) => void;
  'notification:new': (payload: { id: string; conversationId: string; message: string; createdAt: string }) => void;
};

export type Ack<T = { ok: true }> = (response: ({ ok: true } & T) | { ok: false; error: string }) => void;

export const userRoom = (userId: string) => `user:${userId}`;
export const conversationRoom = (conversationId: string) => `conversation:${conversationId}`;
