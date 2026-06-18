import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Send, Smile } from 'lucide-react';
import type { ChatMessage, ConversationSummary } from '@funny-chat/shared';
import { Button } from '../../components/Button';
import { getSocket } from '../../lib/socket';
import { makeTempId } from '../../lib/time';
import { useSessionStore } from '../../store/session';
import { useUIStore } from '../../store/ui';
import { conversationKeys, useMessages } from './queries';
import { getConversationAvatar, getConversationTitle } from './Sidebar';
import { Avatar } from '../../components/Avatar';
import { MessageList } from './MessageList';
import { appendOrReplaceMessage, removeTempMessage } from './messageCache';

const EMPTY_TYPING_USERS: string[] = [];

export function ChatDetail({ conversation }: { conversation?: ConversationSummary }) {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((state) => state.user);
  const setGroupInfoOpen = useUIStore((state) => state.setGroupInfoOpen);
  const typingUsers = useUIStore((state) =>
    conversation ? state.typingByConversation[conversation.id] ?? EMPTY_TYPING_USERS : EMPTY_TYPING_USERS,
  );
  const setTyping = useUIStore((state) => state.setTyping);
  const [content, setContent] = useState('');
  const typingTimer = useRef<number | undefined>(undefined);
  const messagesQuery = useMessages(conversation?.id);
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = messagesQuery;
  const messages = useMemo(() => messagesQuery.data?.messages ?? [], [messagesQuery.data]);
  const loadOlderMessages = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);
  const visibleTypingUsers = useMemo(
    () => typingUsers.filter((id) => id !== currentUser?.id),
    [currentUser?.id, typingUsers],
  );

  useEffect(() => {
    if (!conversation) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const joinConversation = () => {
      socket.emit('conversation:join', { conversationId: conversation.id });
    };
    joinConversation();
    socket.on('connect', joinConversation);
    return () => {
      socket.off('connect', joinConversation);
      socket.emit('conversation:leave', { conversationId: conversation.id });
    };
  }, [conversation?.id]);

  useEffect(() => {
    const socket = getSocket();
    const onTyping = ({ conversationId, userId, isTyping }: { conversationId: string; userId: string; isTyping: boolean }) => {
      setTyping(conversationId, userId, isTyping);
    };
    socket.on('typing:update', onTyping);
    return () => {
      socket.off('typing:update', onTyping);
    };
  }, [setTyping]);

  if (!conversation) {
    return (
      <section className="grid h-full flex-1 place-items-center bg-[var(--bg)] p-6">
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-24 w-24 animate-floaty place-items-center rounded-[2rem] bg-[var(--surface)] text-5xl shadow-inset3d">💌</div>
          <h2 className="text-xl font-black">Pick a chat bubble</h2>
          <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">Conversations update in realtime without joining a global room.</p>
        </div>
      </section>
    );
  }

  function emitTyping() {
    if (!conversation) return;
    const socket = getSocket();
    socket.emit('typing:start', { conversationId: conversation.id });
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => socket.emit('typing:stop', { conversationId: conversation.id }), 900);
  }

  function submitMessage() {
    if (!content.trim() || !conversation || !currentUser) return;
    const tempId = makeTempId();
    const optimistic: ChatMessage = {
      id: tempId,
      tempId,
      conversationId: conversation.id,
      senderId: currentUser.id,
      sender: currentUser,
      type: 'text',
      content: content.trim(),
      reactions: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      pending: true,
    };
    queryClient.setQueryData(conversationKeys.messages(conversation.id), (old: any) => appendOrReplaceMessage(old, optimistic));
    setContent('');
    getSocket().emit('message:send', { conversationId: conversation.id, content: optimistic.content, tempId }, (ack) => {
      if (ack.ok) {
        queryClient.setQueryData(conversationKeys.messages(conversation.id), (old: any) => appendOrReplaceMessage(old, ack.message));
      } else {
        queryClient.setQueryData(conversationKeys.messages(conversation.id), (old: any) => removeTempMessage(old, tempId));
      }
    });
  }

  function send(event: FormEvent) {
    event.preventDefault();
    submitMessage();
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submitMessage();
  }

  return (
    <section className="flex h-full min-w-0 flex-1 flex-col bg-[var(--bg)]">
      <header className="flex items-center gap-3 border-b border-[var(--line)] bg-[var(--surface)] px-4 py-3">
        <Avatar value={getConversationAvatar(conversation, currentUser?.id)} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-black">{getConversationTitle(conversation, currentUser?.id)}</h2>
          <p className="truncate text-xs text-[var(--muted)]">{conversation.memberCount} members · {conversation.type}</p>
        </div>
        <button aria-label="Open group info" className="rounded-xl p-2 hover:bg-[var(--surface-2)]" onClick={() => setGroupInfoOpen(true)}>
          <Info size={19} />
        </button>
      </header>
      <MessageList
        messages={messages}
        hasOlder={Boolean(hasNextPage)}
        isLoadingOlder={isFetchingNextPage}
        loadOlder={loadOlderMessages}
      />
      <AnimatePresence>
        {visibleTypingUsers.length > 0 ? (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-5 pb-1 text-xs text-[var(--muted)]">
            Someone is typing...
          </motion.p>
        ) : null}
      </AnimatePresence>
      <form onSubmit={send} className="border-t border-[var(--line)] bg-[var(--surface)] p-3">
        <div className="flex items-end gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-2">
          <button type="button" aria-label="Pick reaction" className="rounded-xl p-2 hover:bg-[var(--surface)]">
            <Smile size={19} />
          </button>
          <textarea
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              emitTyping();
            }}
            onKeyDown={handleComposerKeyDown}
            rows={1}
            maxLength={4000}
            placeholder="Send a soft little message..."
            className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none"
          />
          <Button className="h-10 w-10 rounded-xl p-0" disabled={!content.trim()}>
            <Send size={18} />
          </Button>
        </div>
      </form>
    </section>
  );
}
