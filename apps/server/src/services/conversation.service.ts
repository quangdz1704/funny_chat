import { Types } from 'mongoose';
import type { ConversationSummary } from '@funny-chat/shared';
import { ConversationModel } from '../models/Conversation.js';
import { ConversationMemberModel } from '../models/ConversationMember.js';
import { UserModel } from '../models/User.js';
import { forbidden, notFound } from '../utils/errors.js';
import { serializeConversation } from './serializers.js';

export async function assertMember(conversationId: string, userId: string) {
  const membership = await ConversationMemberModel.findOne({ conversationId, userId });
  if (!membership) throw forbidden();
  return membership;
}

export async function listMemberUserIds(conversationId: string) {
  const members = await ConversationMemberModel.find({ conversationId }).select('userId').lean();
  return members.map((member) => String(member.userId));
}

export async function summarizeConversation(conversationId: string, forUserId: string): Promise<ConversationSummary> {
  const conversation = await ConversationModel.findById(conversationId);
  if (!conversation) throw notFound('Conversation');
  const memberships = await ConversationMemberModel.find({ conversationId });
  const userIds = memberships.map((member) => member.userId);
  const users = await UserModel.find({ _id: { $in: userIds } });
  const current = memberships.find((member) => String(member.userId) === forUserId);
  return serializeConversation(conversation, {
    unreadCount: current?.unreadCount ?? 0,
    isPinned: current?.isPinned ?? false,
    members: users,
  });
}

export async function listConversations(userId: string) {
  const memberships = await ConversationMemberModel.find({ userId }).sort({ isPinned: -1, updatedAt: -1 });
  const conversationIds = memberships.map((member) => member.conversationId);
  const conversations = await ConversationModel.find({ _id: { $in: conversationIds } }).sort({
    lastMessageAt: -1,
    updatedAt: -1,
  });
  const allMembers = await ConversationMemberModel.find({ conversationId: { $in: conversationIds } });
  const allUserIds = allMembers.map((member) => member.userId);
  const users = await UserModel.find({ _id: { $in: allUserIds } });

  return conversations.map((conversation) => {
    const current = memberships.find((member) => String(member.conversationId) === String(conversation._id));
    const memberDocs = allMembers.filter((member) => String(member.conversationId) === String(conversation._id));
    const memberUsers = users.filter((user) => memberDocs.some((member) => String(member.userId) === String(user._id)));
    return serializeConversation(conversation, {
      unreadCount: current?.unreadCount ?? 0,
      isPinned: current?.isPinned ?? false,
      members: memberUsers,
    });
  });
}

export async function createDirectConversation(currentUserId: string, otherUserId: string) {
  const ids = [currentUserId, otherUserId].sort();
  const directKey = ids.join(':');
  let conversation = await ConversationModel.findOne({ directKey });
  if (!conversation) {
    conversation = await ConversationModel.create({
      type: 'direct',
      directKey,
      memberCount: 2,
      createdBy: currentUserId,
    });
    await ConversationMemberModel.create([
      { conversationId: conversation._id, userId: currentUserId, role: 'owner' },
      { conversationId: conversation._id, userId: otherUserId, role: 'member' },
    ]);
  }
  return summarizeConversation(String(conversation._id), currentUserId);
}

export async function createGroupConversation(currentUserId: string, input: { name: string; avatarUrl?: string; memberIds: string[] }) {
  const uniqueMemberIds = [...new Set([currentUserId, ...input.memberIds])].map((id) => new Types.ObjectId(id));
  const conversation = await ConversationModel.create({
    type: 'group',
    name: input.name,
    avatarUrl: input.avatarUrl,
    memberCount: uniqueMemberIds.length,
    createdBy: currentUserId,
  });
  await ConversationMemberModel.create(
    uniqueMemberIds.map((id) => ({
      conversationId: conversation._id,
      userId: id,
      role: String(id) === currentUserId ? 'owner' : 'member',
    })),
  );
  return summarizeConversation(String(conversation._id), currentUserId);
}

export async function updateConversation(currentUserId: string, conversationId: string, input: { name?: string; avatarUrl?: string | null; isPinned?: boolean }) {
  const membership = await assertMember(conversationId, currentUserId);
  if (typeof input.isPinned === 'boolean') {
    membership.isPinned = input.isPinned;
    await membership.save();
  }
  if (input.name !== undefined || input.avatarUrl !== undefined) {
    if (!['owner', 'admin'].includes(membership.role)) throw forbidden();
    await ConversationModel.updateOne(
      { _id: conversationId },
      { $set: { ...(input.name !== undefined ? { name: input.name } : {}), ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}) } },
    );
  }
  return summarizeConversation(conversationId, currentUserId);
}

export async function addMembers(currentUserId: string, conversationId: string, memberIds: string[]) {
  const membership = await assertMember(conversationId, currentUserId);
  if (!['owner', 'admin'].includes(membership.role)) throw forbidden();
  const existing = await ConversationMemberModel.find({ conversationId, userId: { $in: memberIds } }).select('userId');
  const existingIds = new Set(existing.map((member) => String(member.userId)));
  const toAdd = memberIds.filter((id) => !existingIds.has(id));
  if (toAdd.length) {
    await ConversationMemberModel.create(toAdd.map((userId) => ({ conversationId, userId, role: 'member' })));
    await ConversationModel.updateOne({ _id: conversationId }, { $inc: { memberCount: toAdd.length } });
  }
  return summarizeConversation(conversationId, currentUserId);
}

export async function removeMember(currentUserId: string, conversationId: string, memberId: string) {
  const membership = await assertMember(conversationId, currentUserId);
  if (!['owner', 'admin'].includes(membership.role) && currentUserId !== memberId) throw forbidden();
  await ConversationMemberModel.deleteOne({ conversationId, userId: memberId });
  await ConversationModel.updateOne({ _id: conversationId }, { $inc: { memberCount: -1 } });
}
