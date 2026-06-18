import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { ChatMessage } from '@funny-chat/shared';
import { Avatar } from '../../components/Avatar';
import { formatTime } from '../../lib/time';
import { useSessionStore } from '../../store/session';

export function MessageList({
  messages,
  loadOlder,
  hasOlder,
  isLoadingOlder,
}: {
  messages: ChatMessage[];
  loadOlder: () => void;
  hasOlder: boolean;
  isLoadingOlder: boolean;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [showJump, setShowJump] = useState(false);
  const rowVirtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 76,
    overscan: 10,
  });
  const virtualItems = rowVirtualizer.getVirtualItems();
  const firstVirtualIndex = virtualItems[0]?.index;

  useEffect(() => {
    if (firstVirtualIndex === 0 && hasOlder && !isLoadingOlder) loadOlder();
  }, [firstVirtualIndex, hasOlder, isLoadingOlder, loadOlder]);

  useEffect(() => {
    const el = parentRef.current;
    if (!el || messages.length === 0) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 220) rowVirtualizer.scrollToIndex(messages.length - 1, { align: 'end' });
    else setShowJump(true);
  }, [messages.length, rowVirtualizer]);

  const paddingTop = virtualItems.length > 0 ? virtualItems[0]!.start : 0;
  const paddingBottom = virtualItems.length > 0 ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end : 0;

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={parentRef} className="scrollbar-thin h-full overflow-y-auto px-4 py-3">
        {isLoadingOlder ? <p className="py-2 text-center text-xs text-[var(--muted)]">Loading older bubbles...</p> : null}
        <div style={{ paddingTop, paddingBottom }}>
          {virtualItems.map((virtualRow) => {
            const message = messages[virtualRow.index]!;
            return (
              <div key={message.id} data-index={virtualRow.index} ref={rowVirtualizer.measureElement}>
                <MessageBubble message={message} />
              </div>
            );
          })}
        </div>
      </div>
      {showJump ? (
        <button
          className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white shadow-soft"
          onClick={() => {
            rowVirtualizer.scrollToIndex(messages.length - 1, { align: 'end' });
            setShowJump(false);
          }}
        >
          New messages
        </button>
      ) : null}
    </div>
  );
}

const MessageBubble = memo(function MessageBubble({ message }: { message: ChatMessage }) {
  const currentUserId = useSessionStore((state) => state.user?.id);
  const isMe = message.senderId === currentUserId;
  const reactions = useMemo(() => message.reactions.filter((reaction) => reaction.count > 0), [message.reactions]);
  return (
    <div className={`mb-3 flex gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
      {!isMe ? <Avatar value={message.sender?.avatarUrl} className="h-9 w-9 rounded-xl" /> : null}
      <div className={`max-w-[78%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`rounded-bubble px-4 py-2 shadow-inset3d ${isMe ? 'rounded-tr-md bg-[var(--bubble-me)]' : 'rounded-tl-md bg-[var(--bubble-other)]'}`}
        >
          {!isMe ? <p className="mb-1 text-xs font-bold text-[var(--primary)]">{message.sender?.displayName}</p> : null}
          <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.content}</p>
        </div>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--muted)]">
          <span>{formatTime(message.createdAt)}</span>
          {message.pending ? <span>Sending...</span> : null}
          {message.editedAt ? <span>edited</span> : null}
          {reactions.map((reaction) => (
            <span key={reaction.emoji} className="rounded-full bg-[var(--surface-2)] px-2 py-0.5">{reaction.emoji} {reaction.count}</span>
          ))}
        </div>
      </div>
    </div>
  );
});
