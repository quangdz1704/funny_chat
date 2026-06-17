import { Schema, model, type InferSchemaType } from 'mongoose';

const conversationSchema = new Schema(
  {
    type: { type: String, enum: ['direct', 'group'], required: true, index: true },
    name: { type: String },
    avatarUrl: { type: String },
    memberCount: { type: Number, default: 0 },
    lastMessage: {
      id: String,
      conversationId: String,
      senderId: String,
      content: String,
      createdAt: Date,
      deletedAt: Date,
    },
    lastMessageAt: { type: Date, index: true },
    directKey: { type: String, unique: true, sparse: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

conversationSchema.index({ lastMessageAt: -1 });
conversationSchema.index({ createdBy: 1, updatedAt: -1 });

export type ConversationDoc = InferSchemaType<typeof conversationSchema> & { _id: string };
export const ConversationModel = model('Conversation', conversationSchema);
