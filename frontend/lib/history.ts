/** Chat history kept in this browser, per logged-in user. */
import type { UIMessage } from "ai";

export interface SavedChat { id: string; title: string; updatedAt: number; messages: UIMessage[] }
const MAX_CHATS = 15;

export function loadChats(key: string): SavedChat[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export function storeChats(key: string, chats: SavedChat[]): SavedChat[] {
  const kept = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CHATS);
  // Tool results can be large: drop the oldest chats until it fits.
  for (let n = kept.length; n >= 0; n--) {
    try {
      localStorage.setItem(key, JSON.stringify(kept.slice(0, n)));
      break;
    } catch { /* quota exceeded or storage unavailable */ }
  }
  return kept;
}

export function upsertChat(key: string, id: string, messages: UIMessage[]): SavedChat[] {
  const chats = loadChats(key);
  const old = chats.find((c) => c.id === id);
  if (old && JSON.stringify(old.messages) === JSON.stringify(messages)) return chats;
  const first = messages.find((m) => m.role === "user")?.parts.find((p) => p.type === "text");
  const title = first?.type === "text" ? first.text.slice(0, 48) : "New chat";
  return storeChats(key, [{ id, title, updatedAt: Date.now(), messages }, ...chats.filter((c) => c.id !== id)]);
}