import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';

export const conversationKeys = {
  all: ['conversations'] as const,
  messages: (id: string) => ['messages', id] as const,
};

export function useConversations() {
  return useQuery({
    queryKey: conversationKeys.all,
    queryFn: async () => (await api.listConversations()).data,
  });
}

export function useMessages(conversationId?: string) {
  return useInfiniteQuery({
    queryKey: conversationKeys.messages(conversationId ?? 'none'),
    enabled: Boolean(conversationId),
    queryFn: async ({ pageParam }) => api.messages(conversationId!, pageParam as string | undefined),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    select: (data) => ({
      ...data,
      messages: data.pages.flatMap((page) => page.data),
    }),
  });
}
