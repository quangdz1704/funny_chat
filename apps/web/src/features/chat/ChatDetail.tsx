import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Info, Send, Smile } from 'lucide-react';
import type { ChatMessage, ConversationSummary, Paginated } from '@funny-chat/shared';
import { Button } from '../../components/Button';
import { getSocket } from '../../lib/socket';
import { makeTempId } from '../../lib/time';
import { useSessionStore } from '../../store/session';
import { useUIStore } from '../../store/ui';
import { conversationKeys, useMessages } from './queries';
import { getConversationAvatar, getConversationTitle } from './Sidebar';
import { Avatar } from '../../components/Avatar';
import { MessageList } from './MessageList';

export function ChatDetail({ conversation }: { conversation?: ConversationSummary }) {
  const queryClient = useQueryClient();
  const currentUser = useSessionStore((state) => state.user);
  const setGroupInfoOpen = useUIStore((state) => state.setGroupInfoOpen);
  const typingUsers = useUIStore((state) => (conversation ? state.typingByConversation[conversation.id] ?? [] : []));
  const setTyping = useUIStore((state) => state.setTyping);
  const [content, setContent] = useState('');
  const typingTimer = useRef<number | undefined>(undefined);
  const messagesQuery = useMessages(conversation?.id);
  const messages = useMemo(() => messagesQuery.data?.messages ?? [], [messagesQuery.data]);

  useEffect(() => {
    if (!conversation) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit('conversation:join', { conversationId: conversation.id });
    return () => {
      socket.emit('conversation:leave', { conversationId: conversation.id });
    };
  }, [conversation?.id]);

  useEffect(() => {
    const socket = getSocket();
    const onNew = ({ message }: { message: ChatMessage }) => {
      queryClient.setQueryData(conversationKeys.messages(message.conversationId), (old: any) => appendOrReplaceMessage(old, message));
    };
    const onUpdated = ({ message }: { message: ChatMessage }) => {
      queryClient.setQueryData(conversationKeys.messages(message.conversationId), (old: any) => updateMessage(old, message));
    };
    const onDeleted = ({ conversationId, messageId, deletedAt }: { conversationId: string; messageId: string; deletedAt: string }) => {
      queryClient.setQueryData(conversationKeys.messages(conversationId), (old: any) =>
        updateMessage(old, { id: messageId, conversationId, deletedAt, content: 'Message deleted' } as ChatMessage),
      );
    };
    const onTyping = ({ conversationId, userId, isTyping }: { conversationId: string; userId: string; isTyping: boolean }) => {
      setTyping(conversationId, userId, isTyping);
    };
    socket.on('message:new', onNew);
    socket.on('message:updated', onUpdated);
    socket.on('message:deleted', onDeleted);
    socket.on('typing:update', onTyping);
    return () => {
      socket.off('message:new', onNew);
      socket.off('message:updated', onUpdated);
      socket.off('message:deleted', onDeleted);
      socket.off('typing:update', onTyping);
    };
  }, [queryClient, setTyping]);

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

  function send(event: FormEvent) {
    event.preventDefault();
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
      if (!ack.ok) {
        queryClient.setQueryData(conversationKeys.messages(conversation.id), (old: any) => removeTempMessage(old, tempId));
      }
    });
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
        hasOlder={Boolean(messagesQuery.hasNextPage)}
        isLoadingOlder={messagesQuery.isFetchingNextPage}
        loadOlder={() => messagesQuery.fetchNextPage()}
      />
      <AnimatePresence>
        {typingUsers.filter((id) => id !== currentUser?.id).length > 0 ? (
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
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) send(event);
            }}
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

function appendOrReplaceMessage(old: any, message: ChatMessage) {
  if (!old?.pages) return old;
  const pages: Paginated<ChatMessage>[] = structuredClone(old.pages);
  const lastPage = pages[pages.length - 1];
  if (!lastPage) return old;
  for (const page of pages) {
    const index = page.data.findIndex((item) => item.id === message.id || (message.tempId && item.tempId === message.tempId));
    if (index >= 0) {
      page.data[index] = { ...message, pending: false };
      return { ...old, pages };
    }
  }
  lastPage.data.push({ ...message, pending: false });
  return { ...old, pages };
}

function updateMessage(old: any, message: ChatMessage) {
  if (!old?.pages) return old;
  const pages: Paginated<ChatMessage>[] = structuredClone(old.pages);
  for (const page of pages) {
    const index = page.data.findIndex((item) => item.id === message.id);
    if (index >= 0) page.data[index] = { ...page.data[index], ...message };
  }
  return { ...old, pages };
}

function removeTempMessage(old: any, tempId: string) {
  if (!old?.pages) return old;
  const pages: Paginated<ChatMessage>[] = structuredClone(old.pages);
  for (const page of pages) page.data = page.data.filter((item) => item.tempId !== tempId);
  return { ...old, pages };
}
