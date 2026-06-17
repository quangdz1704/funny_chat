import { Schema, model, type InferSchemaType } from 'mongoose';

const reactionSchema = new Schema(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    messageId: { type: Schema.Types.ObjectId, ref: 'Message', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    emoji: { type: String, required: true },
  },
  { timestamps: true },
);

reactionSchema.index({ messageId: 1, userId: 1, emoji: 1 }, { unique: true });

export type ReactionDoc = InferSchemaType<typeof reactionSchema> & { _id: string };
export const ReactionModel = model('Reaction', reactionSchema);
