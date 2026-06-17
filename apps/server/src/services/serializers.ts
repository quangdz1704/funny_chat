import type { ChatMessage, ConversationSummary, PublicUser, ReactionSummary } from '@funny-chat/shared';
import type { HydratedDocument } from 'mongoose';

export function idOf(value: unknown): string {
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }
  return String(value);
}

export function serializeUser(user: HydratedDocument<any>): PublicUser {
  return {
    id: idOf(user),
    email: user.email,
    displayName: user.displayName,
    username: user.username,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    theme: user.theme,
    status: user.status,
    lastSeenAt: user.lastSeenAt?.toISOString(),
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeMessage(message: HydratedDocument<any>, sender?: HydratedDocument<any>): ChatMessage {
  return {
    id: idOf(message),
    conversationId: idOf(message.conversationId),
    senderId: idOf(message.senderId),
    sender: sender ? serializeUser(sender) : undefined,
    type: message.type,
    content: message.deletedAt ? 'Message deleted' : message.content,
    replyTo: message.replyToId
      ? {
          id: idOf(message.replyToId),
          conversationId: idOf(message.conversationId),
          senderId: '',
          content: '',
          createdAt: message.createdAt.toISOString(),
        }
      : undefined,
    editedAt: message.editedAt?.toISOString(),
    deletedAt: message.deletedAt?.toISOString(),
    reactions: (message.reactions ?? []) as ReactionSummary[],
    tempId: message.tempId,
    createdAt: message.createdAt.toISOString(),
    updatedAt: message.updatedAt.toISOString(),
  };
}

export function serializeConversation(
  conversation: HydratedDocument<any>,
  options: { unreadCount: number; isPinned: boolean; members: HydratedDocument<any>[] },
): ConversationSummary {
  return {
    id: idOf(conversation),
    type: conversation.type,
    name: conversation.name,
    avatarUrl: conversation.avatarUrl,
    memberCount: conversation.memberCount,
    lastMessage: conversation.lastMessage
      ? {
          id: conversation.lastMessage.id,
          conversationId: conversation.lastMessage.conversationId,
          senderId: conversation.lastMessage.senderId,
          content: conversation.lastMessage.content,
          createdAt: conversation.lastMessage.createdAt?.toISOString?.() ?? String(conversation.lastMessage.createdAt),
          deletedAt: conversation.lastMessage.deletedAt?.toISOString?.(),
        }
      : undefined,
    lastMessageAt: conversation.lastMessageAt?.toISOString(),
    unreadCount: options.unreadCount,
    isPinned: options.isPinned,
    members: options.members.map(serializeUser),
    createdBy: idOf(conversation.createdBy),
    updatedAt: conversation.updatedAt.toISOString(),
  };
}
