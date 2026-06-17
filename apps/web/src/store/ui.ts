import { create } from 'zustand';

type UIState = {
  activeConversationId?: string;
  isGroupInfoOpen: boolean;
  isProfileOpen: boolean;
  isCreateGroupOpen: boolean;
  typingByConversation: Record<string, string[]>;
  setActiveConversation: (id?: string) => void;
  setGroupInfoOpen: (open: boolean) => void;
  setProfileOpen: (open: boolean) => void;
  setCreateGroupOpen: (open: boolean) => void;
  setTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
};

export const useUIStore = create<UIState>((set) => ({
  isGroupInfoOpen: false,
  isProfileOpen: false,
  isCreateGroupOpen: false,
  typingByConversation: {},
  setActiveConversation: (activeConversationId) => set({ activeConversationId }),
  setGroupInfoOpen: (isGroupInfoOpen) => set({ isGroupInfoOpen }),
  setProfileOpen: (isProfileOpen) => set({ isProfileOpen }),
  setCreateGroupOpen: (isCreateGroupOpen) => set({ isCreateGroupOpen }),
  setTyping: (conversationId, userId, isTyping) =>
    set((state) => {
      const current = new Set(state.typingByConversation[conversationId] ?? []);
      if (isTyping) current.add(userId);
      else current.delete(userId);
      return { typingByConversation: { ...state.typingByConversation, [conversationId]: [...current] } };
    }),
}));
