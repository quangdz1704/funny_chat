import { Schema, model, type InferSchemaType } from 'mongoose';

const reactionSummarySchema = new Schema(
  {
    emoji: String,
    count: Number,
    userIds: [String],
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['text', 'image', 'file'], default: 'text' },
    content: { type: String, required: true },
    replyToId: { type: Schema.Types.ObjectId, ref: 'Message' },
    editedAt: { type: Date },
    deletedAt: { type: Date },
    reactions: { type: [reactionSummarySchema], default: [] },
    tempId: { type: String },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ conversationId: 1, tempId: 1 }, { unique: true, sparse: true });
messageSchema.index({ senderId: 1, createdAt: -1 });
messageSchema.index({ content: 'text' });

export type MessageDoc = InferSchemaType<typeof messageSchema> & { _id: string };
export const MessageModel = model('Message', messageSchema);
