export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isLinkedInProfileUrl(value: string | null | undefined): boolean {
  const safeUrl = safeHttpUrl(value);
  if (!safeUrl) return false;
  const url = new URL(safeUrl);
  return (url.hostname === 'linkedin.com' || url.hostname === 'www.linkedin.com')
    && /^\/in\/[^/]+\/?$/.test(url.pathname);
}
