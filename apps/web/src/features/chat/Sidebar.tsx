import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { LogOut, MessageCirclePlus, Search, Settings } from 'lucide-react';
import type { ConversationSummary } from '@funny-chat/shared';
import { Avatar } from '../../components/Avatar';
import { formatTime } from '../../lib/time';
import { useSessionStore } from '../../store/session';
import { useUIStore } from '../../store/ui';

export function Sidebar({ conversations }: { conversations: ConversationSummary[] }) {
  const [q, setQ] = useState('');
  const user = useSessionStore((state) => state.user);
  const clear = useSessionStore((state) => state.clear);
  const activeId = useUIStore((state) => state.activeConversationId);
  const setActive = useUIStore((state) => state.setActiveConversation);
  const setProfileOpen = useUIStore((state) => state.setProfileOpen);
  const setCreateGroupOpen = useUIStore((state) => state.setCreateGroupOpen);
  const filtered = useMemo(
    () =>
      conversations.filter((conversation) => {
        const title = getConversationTitle(conversation, user?.id);
        return title.toLowerCase().includes(q.toLowerCase());
      }),
    [conversations, q, user?.id],
  );

  return (
    <aside className="flex h-full min-h-0 w-full flex-col border-r border-[var(--line)] bg-[var(--surface)] md:w-[360px]">
      <header className="flex items-center gap-3 border-b border-[var(--line)] p-4">
        <Avatar value={user?.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-[var(--muted)]">Signed in as</p>
          <p className="truncate font-bold">{user?.displayName}</p>
        </div>
        <button aria-label="Profile settings" className="rounded-xl p-2 hover:bg-[var(--surface-2)]" onClick={() => setProfileOpen(true)}>
          <Settings size={18} />
        </button>
        <button aria-label="Logout" className="rounded-xl p-2 hover:bg-[var(--surface-2)]" onClick={clear}>
          <LogOut size={18} />
        </button>
      </header>
      <div className="p-4">
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2">
          <Search size={17} className="text-[var(--muted)]" />
          <input className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" />
          <button aria-label="Create group" className="rounded-xl p-1 hover:bg-[var(--surface)]" onClick={() => setCreateGroupOpen(true)}>
            <MessageCirclePlus size={18} />
          </button>
        </div>
      </div>
      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {filtered.map((conversation) => (
          <motion.button
            layout
            key={conversation.id}
            onClick={() => setActive(conversation.id)}
            className={`mb-2 flex w-full items-center gap-3 rounded-2xl p-3 text-left transition ${activeId === conversation.id ? 'bg-[var(--surface-2)] shadow-inset3d' : 'hover:bg-[var(--surface-2)]'}`}
          >
            <div className="relative">
              <Avatar value={getConversationAvatar(conversation, user?.id)} />
              {conversation.members.some((member) => member.status === 'online' && member.id !== user?.id) ? (
                <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[var(--surface)] bg-emerald-400" />
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-bold">{getConversationTitle(conversation, user?.id)}</p>
                <span className="ml-auto shrink-0 text-xs text-[var(--muted)]">{formatTime(conversation.lastMessageAt)}</span>
              </div>
              <p className="truncate text-sm text-[var(--muted)]">{conversation.lastMessage?.content ?? 'No messages yet'}</p>
            </div>
            {conversation.unreadCount > 0 ? (
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[var(--primary)] px-2 text-xs font-bold text-white">
                {conversation.unreadCount}
              </span>
            ) : null}
          </motion.button>
        ))}
      </div>
    </aside>
  );
}

export function getConversationTitle(conversation: ConversationSummary, currentUserId?: string) {
  if (conversation.type === 'group') return conversation.name ?? 'Untitled group';
  return conversation.members.find((member) => member.id !== currentUserId)?.displayName ?? 'Direct message';
}

export function getConversationAvatar(conversation: ConversationSummary, currentUserId?: string) {
  if (conversation.type === 'group') return conversation.avatarUrl ?? 'emoji:💬';
  return conversation.members.find((member) => member.id !== currentUserId)?.avatarUrl ?? 'emoji:🙂';
}
