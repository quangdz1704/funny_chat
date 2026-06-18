import { Types } from 'mongoose';
import type { ChatMessage, ReadReceipt } from '@funny-chat/shared';
import { ConversationModel } from '../models/Conversation.js';
import { ConversationMemberModel } from '../models/ConversationMember.js';
import { MessageModel } from '../models/Message.js';
import { MessageReadModel } from '../models/MessageRead.js';
import { ReactionModel } from '../models/Reaction.js';
import { UserModel } from '../models/User.js';
import { forbidden, notFound } from '../utils/errors.js';
import { sanitizeMessageContent } from '../utils/sanitize.js';
import { assertMember } from './conversation.service.js';
import { serializeMessage } from './serializers.js';

export async function listMessages(userId: string, conversationId: string, params: { cursor?: string; limit: number }) {
  await assertMember(conversationId, userId);
  const query: Record<string, unknown> = { conversationId };
  if (params.cursor) query.createdAt = { $lt: new Date(params.cursor) };
  const docs = await MessageModel.find(query).sort({ createdAt: -1 }).limit(params.limit + 1);
  const hasMore = docs.length > params.limit;
  const page = hasMore ? docs.slice(0, params.limit) : docs;
  const senderIds = [...new Set(page.map((message) => String(message.senderId)))];
  const senders = await UserModel.find({ _id: { $in: senderIds } });
  const messages = page
    .map((message) => serializeMessage(message, senders.find((user) => String(user._id) === String(message.senderId))))
    .reverse();
  return {
    data: messages,
    nextCursor: hasMore ? page[page.length - 1]?.createdAt.toISOString() : undefined,
  };
}

export async function createMessage(
  userId: string,
  input: { conversationId: string; content: string; tempId: string; replyToId?: string },
): Promise<ChatMessage> {
  await assertMember(input.conversationId, userId);
  const content = sanitizeMessageContent(input.content);
  let message = await MessageModel.findOne({ conversationId: input.conversationId, tempId: input.tempId });
  let createdMessage = false;
  if (!message) {
    try {
      message = await MessageModel.create({
        conversationId: input.conversationId,
        senderId: userId,
        content,
        tempId: input.tempId,
        replyToId: input.replyToId ? new Types.ObjectId(input.replyToId) : undefined,
      });
      createdMessage = true;
    } catch (error) {
      if (!isDuplicateKeyError(error)) throw error;
      message = await MessageModel.findOne({ conversationId: input.conversationId, tempId: input.tempId });
      if (!message) throw error;
    }
  }
  if (createdMessage) {
    await ConversationModel.updateOne(
      { _id: input.conversationId },
      {
        $set: {
          lastMessage: {
            id: String(message._id),
            conversationId: input.conversationId,
            senderId: userId,
            content,
            createdAt: message.createdAt,
          },
          lastMessageAt: message.createdAt,
        },
      },
    );
    await ConversationMemberModel.updateMany(
      { conversationId: input.conversationId, userId: { $ne: userId } },
      { $inc: { unreadCount: 1 } },
    );
    await ConversationMemberModel.updateOne({ conversationId: input.conversationId, userId }, { unreadCount: 0 });
  }
  const sender = await UserModel.findById(userId);
  return serializeMessage(message, sender ?? undefined);
}

function isDuplicateKeyError(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 11000);
}

export async function editMessage(userId: string, input: { conversationId: string; messageId: string; content: string }) {
  await assertMember(input.conversationId, userId);
  const message = await MessageModel.findOne({ _id: input.messageId, conversationId: input.conversationId });
  if (!message) throw notFound('Message');
  if (String(message.senderId) !== userId) throw forbidden();
  message.content = sanitizeMessageContent(input.content);
  message.editedAt = new Date();
  await message.save();
  const sender = await UserModel.findById(userId);
  return serializeMessage(message, sender ?? undefined);
}

export async function deleteMessage(userId: string, input: { conversationId: string; messageId: string }) {
  await assertMember(input.conversationId, userId);
  const message = await MessageModel.findOne({ _id: input.messageId, conversationId: input.conversationId });
  if (!message) throw notFound('Message');
  if (String(message.senderId) !== userId) throw forbidden();
  message.deletedAt = new Date();
  message.content = '';
  await message.save();
  return { conversationId: input.conversationId, messageId: input.messageId, deletedAt: message.deletedAt.toISOString() };
}

export async function markSeen(userId: string, conversationId: string, messageId: string): Promise<ReadReceipt> {
  await assertMember(conversationId, userId);
  const readAt = new Date();
  await MessageReadModel.updateOne(
    { conversationId, userId, messageId },
    { $set: { readAt } },
    { upsert: true },
  );
  await ConversationMemberModel.updateOne(
    { conversationId, userId },
    { $set: { unreadCount: 0, lastReadMessageId: messageId, lastReadAt: readAt } },
  );
  return { conversationId, messageId, userId, readAt: readAt.toISOString() };
}

export async function setReaction(userId: string, input: { conversationId: string; messageId: string; emoji: string }, add: boolean) {
  await assertMember(input.conversationId, userId);
  if (add) {
    await ReactionModel.updateOne({ messageId: input.messageId, userId, emoji: input.emoji }, { $setOnInsert: input }, { upsert: true });
  } else {
    await ReactionModel.deleteOne({ messageId: input.messageId, userId, emoji: input.emoji });
  }
  const reactions = await ReactionModel.aggregate([
    { $match: { messageId: new Types.ObjectId(input.messageId) } },
    { $group: { _id: '$emoji', count: { $sum: 1 }, userIds: { $push: { $toString: '$userId' } } } },
    { $project: { _id: 0, emoji: '$_id', count: 1, userIds: 1 } },
  ]);
  await MessageModel.updateOne({ _id: input.messageId }, { $set: { reactions } });
  return reactions;
}

export async function searchMessages(userId: string, q: string) {
  const memberships = await ConversationMemberModel.find({ userId }).select('conversationId').lean();
  const conversationIds = memberships.map((member) => member.conversationId);
  const docs = await MessageModel.find({
    conversationId: { $in: conversationIds },
    $text: { $search: q },
    deletedAt: null,
  })
    .sort({ createdAt: -1 })
    .limit(30);
  return docs.map((message) => serializeMessage(message));
}
