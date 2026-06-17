import type {
  AuthResponse,
  ChatMessage,
  ConversationSummary,
  Paginated,
  PublicUser,
  ThemeName,
} from '@funny-chat/shared';
import { useSessionStore } from '../store/session';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useSessionStore.getState().tokens?.accessToken;
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: { message: response.statusText } }));
    throw new Error(body.error?.message ?? 'Request failed');
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: { email: string; password: string; displayName: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request<{ user: PublicUser }>('/auth/me'),
  logout: (refreshToken: string) =>
    request<void>('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
  listConversations: () => request<{ data: ConversationSummary[] }>('/conversations'),
  createDirect: (userId: string) =>
    request<{ conversation: ConversationSummary }>('/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  createGroup: (body: { name: string; avatarUrl?: string; memberIds: string[] }) =>
    request<{ conversation: ConversationSummary }>('/conversations/group', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  messages: (conversationId: string, cursor?: string) =>
    request<Paginated<ChatMessage>>(`/conversations/${conversationId}/messages?limit=35${cursor ? `&cursor=${cursor}` : ''}`),
  markRead: (conversationId: string, messageId: string) =>
    request(`/conversations/${conversationId}/read`, { method: 'POST', body: JSON.stringify({ messageId }) }),
  searchUsers: (q: string) => request<{ data: PublicUser[] }>(`/users/search?q=${encodeURIComponent(q)}`),
  updateProfile: (body: { displayName?: string; bio?: string; avatarUrl?: string; theme?: ThemeName }) =>
    request<{ user: PublicUser }>('/users/me', { method: 'PATCH', body: JSON.stringify(body) }),
};
