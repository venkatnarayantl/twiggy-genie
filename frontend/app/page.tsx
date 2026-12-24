"use client";
import { useEffect, useState } from "react";
import { AuthScreen } from "@/components/AuthScreen";
import { Chat } from "@/components/Chat";
import { api } from "@/lib/api";

const KEY = "twiggy:token";

export default function Home() {
  const [token, setToken] = useState<string | null | undefined>(undefined);

  function save(next: string | null) {
    try {
      if (next) localStorage.setItem(KEY, next);
      else localStorage.removeItem(KEY);
    } catch { /* storage unavailable: keep the session in memory */ }
    setToken(next);
  }

  useEffect(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(KEY); } catch { /* ignore */ }
    setToken(stored);
    if (stored) api("/api/auth/profile", stored).catch((e) => e.status === 401 && save(null));
  }, []);

  if (token === undefined) return null;
  return token ? <Chat key={token} token={token} onLogout={() => save(null)} /> : <AuthScreen onToken={save} />;
}
