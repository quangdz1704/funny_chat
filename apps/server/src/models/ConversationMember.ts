import { Schema, model, type InferSchemaType } from 'mongoose';

const conversationMemberSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['owner', 'admin', 'member'], default: 'member' },
    unreadCount: { type: Number, default: 0 },
    lastReadMessageId: { type: Schema.Types.ObjectId, ref: 'Message' },
    lastReadAt: { type: Date },
    isPinned: { type: Boolean, default: false },
    mutedUntil: { type: Date },
  },
  { timestamps: true },
);

conversationMemberSchema.index({ userId: 1, conversationId: 1 }, { unique: true });
conversationMemberSchema.index({ conversationId: 1, role: 1 });

export type ConversationMemberDoc = InferSchemaType<typeof conversationMemberSchema> & { _id: string };
export const ConversationMemberModel = model('ConversationMember', conversationMemberSchema);
