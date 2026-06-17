import { Schema, model, type InferSchemaType } from 'mongoose';

const messageReadSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    messageId: { type: Schema.Types.ObjectId, ref: 'Message', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    readAt: { type: Date, required: true },
  },
  { timestamps: true },
);

messageReadSchema.index({ conversationId: 1, userId: 1, messageId: 1 }, { unique: true });

export type MessageReadDoc = InferSchemaType<typeof messageReadSchema> & { _id: string };
export const MessageReadModel = model('MessageRead', messageReadSchema);
