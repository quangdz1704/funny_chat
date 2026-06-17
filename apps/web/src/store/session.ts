import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthTokens, PublicUser, ThemeName } from '@funny-chat/shared';

type SessionState = {
  user?: PublicUser;
  tokens?: AuthTokens;
  theme: ThemeName;
  setSession: (user: PublicUser, tokens: AuthTokens) => void;
  setUser: (user: PublicUser) => void;
  setTheme: (theme: ThemeName) => void;
  clear: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      theme: 'candy',
      setSession: (user, tokens) => {
        document.documentElement.dataset.theme = user.theme;
        set({ user, tokens, theme: user.theme });
      },
      setUser: (user) => {
        document.documentElement.dataset.theme = user.theme;
        set({ user, theme: user.theme });
      },
      setTheme: (theme) => {
        document.documentElement.dataset.theme = theme;
        set((state) => ({ theme, user: state.user ? { ...state.user, theme } : undefined }));
      },
      clear: () => set({ user: undefined, tokens: undefined }),
    }),
    {
      name: 'funny-chat-session',
      onRehydrateStorage: () => (state) => {
        document.documentElement.dataset.theme = state?.theme ?? 'candy';
      },
    },
  ),
);
