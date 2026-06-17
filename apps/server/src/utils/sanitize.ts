export function sanitizeMessageContent(value: string) {
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim();
}

export function toUsername(displayName: string) {
  return displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}
