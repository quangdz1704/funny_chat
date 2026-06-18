import type { ChatMessage, Paginated } from '@funny-chat/shared';

export function appendOrReplaceMessage(old: any, message: ChatMessage) {
  const normalizedMessage = { ...message, pending: message.pending ?? false };
  if (!old?.pages) {
    return { pages: [{ data: [normalizedMessage] }], pageParams: [undefined] };
  }
  const pages: Paginated<ChatMessage>[] = structuredClone(old.pages);
  const lastPage = pages[pages.length - 1];
  if (!lastPage) return old;
  for (const page of pages) {
    const index = page.data.findIndex((item) => item.id === message.id || (message.tempId && item.tempId === message.tempId));
    if (index >= 0) {
      page.data[index] = normalizedMessage;
      return { ...old, pages };
    }
  }
  lastPage.data.push(normalizedMessage);
  return { ...old, pages };
}

export function updateMessage(old: any, message: ChatMessage) {
  if (!old?.pages) return old;
  const pages: Paginated<ChatMessage>[] = structuredClone(old.pages);
  for (const page of pages) {
    const index = page.data.findIndex((item) => item.id === message.id);
    if (index >= 0) page.data[index] = { ...page.data[index], ...message };
  }
  return { ...old, pages };
}

export function removeTempMessage(old: any, tempId: string) {
  if (!old?.pages) return old;
  const pages: Paginated<ChatMessage>[] = structuredClone(old.pages);
  for (const page of pages) page.data = page.data.filter((item) => item.tempId !== tempId);
  return { ...old, pages };
}
