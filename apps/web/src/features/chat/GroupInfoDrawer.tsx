import { X } from 'lucide-react';
import type { ConversationSummary } from '@funny-chat/shared';
import { Avatar } from '../../components/Avatar';
import { useUIStore } from '../../store/ui';

export function GroupInfoDrawer({ conversation }: { conversation?: ConversationSummary }) {
  const open = useUIStore((state) => state.isGroupInfoOpen);
  const setOpen = useUIStore((state) => state.setGroupInfoOpen);
  if (!open || !conversation) return null;
  return (
    <aside className="fixed right-0 top-0 z-30 h-full w-full max-w-sm border-l border-[var(--line)] bg-[var(--surface)] p-4 shadow-soft">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-black">Conversation info</h2>
        <button aria-label="Close" className="rounded-xl p-2 hover:bg-[var(--surface-2)]" onClick={() => setOpen(false)}>
          <X size={18} />
        </button>
      </div>
      <div className="mb-5 text-center">
        <Avatar value={conversation.avatarUrl ?? 'emoji:💬'} className="mx-auto h-20 w-20 rounded-[1.5rem]" />
        <p className="mt-3 font-black">{conversation.name ?? 'Direct message'}</p>
        <p className="text-sm text-[var(--muted)]">{conversation.memberCount} members</p>
      </div>
      <div className="space-y-2">
        {conversation.members.map((member) => (
          <div key={member.id} className="flex items-center gap-3 rounded-2xl bg-[var(--surface-2)] p-3">
            <Avatar value={member.avatarUrl} className="h-10 w-10 rounded-xl" />
            <div className="min-w-0">
              <p className="truncate font-bold">{member.displayName}</p>
              <p className="text-xs text-[var(--muted)]">{member.status}</p>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
