const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function parseId(value: string): string | null {
  const raw = value.trim();
  if (uuid.test(raw)) return raw;
  try {
    const url = new URL(raw);
    const id = url.searchParams.get("share");
    return (url.protocol === "https:" || url.protocol === "http:") && id && uuid.test(id) ? id : null;
  } catch { return null; }
}
export function shareUrl(id: string) {
  const url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set("share", id);
  url.hash = "/school-case";
  return url.toString();
}
export function clearShareParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("share")) return;
  url.searchParams.delete("share");
  window.history.replaceState(window.history.state, "", url);
}

