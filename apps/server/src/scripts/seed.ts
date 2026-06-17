import bcrypt from 'bcryptjs';
import { connectMongo } from '../db/mongoose.js';
import { UserModel } from '../models/User.js';
import { ConversationModel } from '../models/Conversation.js';
import { ConversationMemberModel } from '../models/ConversationMember.js';
import { MessageModel } from '../models/Message.js';

const demoUsers = [
  { email: 'mika@funnychat.dev', displayName: 'Mika Moon', username: 'mika-moon', avatarUrl: 'emoji:🌙' },
  { email: 'boba@funnychat.dev', displayName: 'Boba Bean', username: 'boba-bean', avatarUrl: 'emoji:🧋' },
  { email: 'nori@funnychat.dev', displayName: 'Nori Wave', username: 'nori-wave', avatarUrl: 'emoji:🌊' },
];

async function main() {
  await connectMongo();
  await Promise.all([
    UserModel.deleteMany({ email: /@funnychat\.dev$/ }),
    ConversationModel.deleteMany({ name: /FunnyChat|Pastel/ }),
  ]);
  await ConversationMemberModel.deleteMany({});
  await MessageModel.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 12);
  const users = await UserModel.create(demoUsers.map((user) => ({ ...user, passwordHash, theme: 'candy' })));
  const group = await ConversationModel.create({
    type: 'group',
    name: 'FunnyChat Launch Room',
    avatarUrl: 'emoji:🥳',
    memberCount: users.length,
    createdBy: users[0]._id,
  });
  await ConversationMemberModel.create(
    users.map((user, index) => ({
      conversationId: group._id,
      userId: user._id,
      role: index === 0 ? 'owner' : 'member',
    })),
  );
  const messages = await MessageModel.create([
    { conversationId: group._id, senderId: users[0]._id, content: 'Welcome to FunnyChat 3D!', tempId: 'seed-1' },
    { conversationId: group._id, senderId: users[1]._id, content: 'Pastel bubbles are ready.', tempId: 'seed-2' },
    { conversationId: group._id, senderId: users[2]._id, content: 'Realtime vibes online.', tempId: 'seed-3' },
  ]);
  const last = messages[messages.length - 1];
  await ConversationModel.updateOne(
    { _id: group._id },
    {
      lastMessage: {
        id: String(last._id),
        conversationId: String(group._id),
        senderId: String(last.senderId),
        content: last.content,
        createdAt: last.createdAt,
      },
      lastMessageAt: last.createdAt,
    },
  );
  console.log('Seed complete. Demo login: mika@funnychat.dev / password123');
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
