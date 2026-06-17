export function formatTime(value?: string) {
  if (!value) return '';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}

export function makeTempId() {
  return `temp-${crypto.randomUUID()}`;
}
