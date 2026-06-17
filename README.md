# FunnyChat 3D

FunnyChat 3D is a production-style realtime chat MVP built with React, TypeScript, Fastify, Socket.IO, MongoDB and Redis-ready scaling. The UI aims for a playful soft-3D pastel feel while the architecture avoids tutorial shortcuts like global socket rooms or frontend-only state.

## 1. Requirement Analysis

Priority MVP implemented:

- Email/password auth with bcrypt password hashing, JWT access token and refresh token persistence.
- Protected REST APIs and JWT-authenticated Socket.IO connections.
- Direct and group conversation models, chat list, chat detail and group info drawer.
- Realtime `message:send`, edit/delete hooks, seen receipts, typing indicators, reactions and presence events.
- Optimistic UI with `tempId`, React Query cache reconciliation and virtualized message rendering.
- Themeable UI: Light, Dark, Candy, Ocean and Sunset.
- Docker Compose for MongoDB and Redis.
- Seed data for local testing.

Google OAuth is scaffolded at the API contract level (`POST /auth/google`) and intentionally returns a setup error until `GOOGLE_CLIENT_ID` and provider verification are wired. Setup notes live in [docs/GOOGLE_OAUTH.md](docs/GOOGLE_OAUTH.md).

## 2. Architecture Overview

```txt
funny-chat-3d/
  apps/
    web/        React + Vite + TanStack Query + Zustand + Socket.IO client
    server/     Fastify + Socket.IO + Mongoose + JWT
  packages/
    shared/     Zod schemas, TypeScript types, socket event contracts
```

Core decisions:

- Shared package is contract-first. Frontend and backend share Zod schemas and typed Socket.IO event maps.
- React Query owns server data. Zustand stores only lightweight session/UI/socket-facing state.
- Socket rooms are scoped:
  - `user:{userId}` for chat list updates, notifications, unread counts and personal events.
  - `conversation:{conversationId}` for active chat detail message streams.
- Redis adapter is enabled when `REDIS_URL` exists, allowing many backend instances to broadcast across nodes.
- Presence supports multiple tabs/devices by tracking socket IDs per user. A user is offline only when the final socket disconnects.

## 3. Database Schema

Collections:

- `users`: email, passwordHash, googleId, displayName, username, bio, avatarUrl, theme, status, lastSeenAt.
- `conversations`: type, name, avatarUrl, memberCount, lastMessage, lastMessageAt, directKey, createdBy.
- `conversation_members`: conversationId, userId, role, unreadCount, lastReadMessageId, lastReadAt, isPinned.
- `messages`: conversationId, senderId, type, content, replyToId, editedAt, deletedAt, reactions, tempId.
- `message_reads`: conversationId, messageId, userId, readAt.
- `reactions`: conversationId, messageId, userId, emoji.
- `notifications`: userId, conversationId, type, message, readAt.
- `refresh_tokens`: userId, tokenHash, expiresAt, revokedAt.

Important indexes:

- `messages: { conversationId: 1, createdAt: -1 }`
- `messages: { conversationId: 1, tempId: 1 } unique sparse`
- `conversation_members: { userId: 1, conversationId: 1 } unique`
- `conversation_members: { conversationId: 1, role: 1 }`
- `conversations: { lastMessageAt: -1 }`
- `conversations: { directKey: 1 } unique sparse`
- text indexes for message/user search.

## 4. Socket Event Contract

Client emits:

- `conversation:join`: joins `conversation:{conversationId}` when the chat detail opens.
- `conversation:leave`: leaves the active conversation room.
- `message:send`: sends `{ conversationId, content, tempId, replyToId? }`.
- `message:edit`, `message:delete`: detail room events after authorization.
- `message:seen`: read receipt for active chat detail.
- `typing:start`, `typing:stop`: detail-only, debounced by the client.
- `reaction:add`, `reaction:remove`: updates reaction summary for a message.

Server emits:

- Chat detail: `message:new`, `message:updated`, `message:deleted`, `message:seen:update`, `typing:update`, `reaction:update`.
- Chat list/personal room: `conversation:update`, `notification:new`, `presence:update`.

Message send flow:

1. Client appends an optimistic message with `tempId`.
2. Client emits `message:send`.
3. Server validates payload and membership.
4. Server persists message in MongoDB using unique `{ conversationId, tempId }` for duplicate protection.
5. Server emits `message:new` to `conversation:{conversationId}`.
6. Server emits `conversation:update` to every member's `user:{userId}` room.
7. Client replaces the optimistic row by matching `tempId`.

## 5. API Contract

Base path: `http://localhost:4000/api`

Auth:

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/google`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`

Conversations:

- `GET /conversations`
- `POST /conversations/direct`
- `POST /conversations/group`
- `GET /conversations/:id`
- `PATCH /conversations/:id`
- `POST /conversations/:id/members`
- `DELETE /conversations/:id/members/:userId`

Messages:

- `GET /conversations/:id/messages?cursor=&limit=`
- `POST /conversations/:id/read`
- `GET /messages/search?q=`

Users:

- `GET /users/search?q=`
- `GET /users/:id`
- `PATCH /users/me`

All errors use:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": {}
  }
}
```

## 6. UI/UX Design

The UI uses soft surfaces, pastel tokens and restrained animation:

- Splash/auth screen with a soft floating bubble.
- Rounded chat bubbles with subtle inset depth.
- Emoji/3D-style avatars via native emoji placeholders.
- Micro-interactions on buttons, message sending and typing indicators.
- Themes are CSS custom properties, selected per user profile.
- Mobile layout collapses sidebar/detail for narrower screens.
- Empty/loading/error states are implemented for core routes.

No external visual assets are currently downloaded. See `ASSETS.md`.

## 7. Run Locally

```bash
cp .env.example .env
docker compose up -d
npm install
npm run seed
npm run dev
```

Open:

- Web: `http://localhost:5173`
- API health: `http://localhost:4000/health`

Demo login after seed:

- `mika@funnychat.dev` / `password123`
- `boba@funnychat.dev` / `password123`
- `nori@funnychat.dev` / `password123`

Google OAuth local credential setup: [docs/GOOGLE_OAUTH.md](docs/GOOGLE_OAUTH.md).

## 8. Realtime Test Checklist

- Open two browsers or one normal window plus one incognito window.
- Login as Mika in one and Boba in the other.
- Confirm both sockets authenticate and users show online.
- Open the same group conversation in both clients.
- Send a message from Mika.
- Verify Boba receives `message:new` in the chat detail without refresh.
- Verify Boba chat list moves the conversation to the top via `conversation:update`.
- Verify Mika optimistic message is replaced by the persisted message using `tempId`.
- Type in one client and verify the other sees the typing indicator.
- Refresh one tab and verify reconnect rejoins personal room.
- Close all tabs for a user and verify presence eventually becomes offline.
- Send messages quickly and confirm duplicate `tempId` does not create duplicates.
- Scroll up a long message list and verify new messages do not force-scroll unless near bottom.

## 9. Production Roadmap

- Complete Google OAuth with official token verification and account linking.
- Move refresh token transport to httpOnly secure SameSite cookies.
- Add CSRF strategy for cookie-authenticated endpoints.
- Add Redis-backed rate limits for login and message sending.
- Add moderation controls, spam scoring and per-conversation send quotas.
- Add file uploads through signed object-storage URLs and antivirus scanning.
- Add notification fanout worker instead of inline notification writes.
- Add message archive strategy by `conversationId + createdAt` and cold storage.
- Add OpenTelemetry traces for REST/socket events.
- Add contract tests for shared event maps and integration tests with multiple socket clients.
- Add deployment manifests, health checks, graceful shutdown and zero-downtime socket draining.
