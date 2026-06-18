import { useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ChatMessage, ConversationSummary } from '@funny-chat/shared';
import { closeSocket, getSocket } from '../../lib/socket';
import { useSessionStore } from '../../store/session';
import { useUIStore } from '../../store/ui';
import { ChatDetail } from './ChatDetail';
import { CreateGroupModal } from './CreateGroupModal';
import { GroupInfoDrawer } from './GroupInfoDrawer';
import { ProfileModal } from './ProfileModal';
import { Sidebar } from './Sidebar';
import { conversationKeys, useConversations } from './queries';
import { appendOrReplaceMessage, updateMessage } from './messageCache';

export function ChatApp() {
  const queryClient = useQueryClient();
  const user = useSessionStore((state) => state.user);
  const activeId = useUIStore((state) => state.activeConversationId);
  const setActive = useUIStore((state) => state.setActiveConversation);
  const conversationsQuery = useConversations();
  const conversations = conversationsQuery.data ?? [];
  const activeConversation = useMemo(() => conversations.find((item) => item.id === activeId), [activeId, conversations]);

  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    socket.connect();
    const onConversationUpdate = ({ conversation }: { conversation: ConversationSummary }) => {
      queryClient.setQueryData<ConversationSummary[]>(conversationKeys.all, (old = []) => {
        const next = [conversation, ...old.filter((item) => item.id !== conversation.id)];
        return next.sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || new Date(b.lastMessageAt ?? b.updatedAt).getTime() - new Date(a.lastMessageAt ?? a.updatedAt).getTime());
      });
      if (!activeId) setActive(conversation.id);
      if (conversation.id === activeId) {
        void queryClient.invalidateQueries({ queryKey: conversationKeys.messages(conversation.id) });
      }
    };
    const onNewMessage = ({ message }: { message: ChatMessage }) => {
      queryClient.setQueryData(conversationKeys.messages(message.conversationId), (old: any) => appendOrReplaceMessage(old, message));
    };
    const onUpdatedMessage = ({ message }: { message: ChatMessage }) => {
      queryClient.setQueryData(conversationKeys.messages(message.conversationId), (old: any) => updateMessage(old, message));
    };
    const onDeletedMessage = ({ conversationId, messageId, deletedAt }: { conversationId: string; messageId: string; deletedAt: string }) => {
      queryClient.setQueryData(conversationKeys.messages(conversationId), (old: any) =>
        updateMessage(old, { id: messageId, conversationId, deletedAt, content: 'Message deleted' } as ChatMessage),
      );
    };
    const onPresenceUpdate = () => queryClient.invalidateQueries({ queryKey: conversationKeys.all });
    socket.on('conversation:update', onConversationUpdate);
    socket.on('message:new', onNewMessage);
    socket.on('message:updated', onUpdatedMessage);
    socket.on('message:deleted', onDeletedMessage);
    socket.on('presence:update', onPresenceUpdate);
    return () => {
      socket.off('conversation:update', onConversationUpdate);
      socket.off('message:new', onNewMessage);
      socket.off('message:updated', onUpdatedMessage);
      socket.off('message:deleted', onDeletedMessage);
      socket.off('presence:update', onPresenceUpdate);
    };
  }, [activeId, queryClient, setActive, user]);

  useEffect(() => {
    return () => closeSocket();
  }, []);

  useEffect(() => {
    if (!activeId && conversations[0]) setActive(conversations[0].id);
  }, [activeId, conversations, setActive]);

  if (conversationsQuery.isLoading) {
    return <div className="grid min-h-screen place-items-center bg-[var(--bg)] text-lg font-black">🫧 Loading FunnyChat...</div>;
  }

  if (conversationsQuery.error) {
    return <div className="grid min-h-screen place-items-center bg-[var(--bg)] text-red-600">{conversationsQuery.error.message}</div>;
  }

  return (
    <main className="h-screen overflow-hidden bg-[var(--bg)] p-0 md:p-4">
      <div className="soft-panel mx-auto flex h-full max-w-7xl overflow-hidden rounded-none md:rounded-[1.5rem]">
        <div className={`${activeConversation ? 'hidden md:block' : 'block'} w-full md:w-auto`}>
          <Sidebar conversations={conversations} />
        </div>
        <ChatDetail conversation={activeConversation} />
      </div>
      <ProfileModal />
      <CreateGroupModal />
      <GroupInfoDrawer conversation={activeConversation} />
    </main>
  );
}
