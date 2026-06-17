import { Schema, model, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String },
    googleId: { type: String, index: true, sparse: true },
    displayName: { type: String, required: true },
    username: { type: String, required: true, unique: true, index: true },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: 'emoji:🙂' },
    theme: { type: String, enum: ['light', 'dark', 'candy', 'ocean', 'sunset'], default: 'candy' },
    status: { type: String, enum: ['online', 'offline', 'away'], default: 'offline' },
    lastSeenAt: { type: Date },
  },
  { timestamps: true },
);

userSchema.index({ displayName: 'text', username: 'text', email: 'text' });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: string };
export const UserModel = model('User', userSchema);
