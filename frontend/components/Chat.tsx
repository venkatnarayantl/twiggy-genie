"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { Cart, unwrap } from "@/lib/tools";
import { speak, useVoiceInput } from "@/lib/voice";
import { ProfileDrawer } from "./ProfileDrawer";
import { Sidebar } from "./Sidebar";
import { CartLines, ToolTrace } from "./ToolTrace";

const EXAMPLES = [
  "Order something spicy under ₹300 in 30 minutes, no peanuts",
  "Kuch light veg lunch mangwa do",
  "Chicken biryani for two",
];
const textOf = (m: UIMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join(" ").trim();

export function Chat({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [input, setInput] = useState("");
  const [readAloud, setReadAloud] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);
  const [updates, setUpdates] = useState<string[]>([]);
  const [orderId, setOrderId] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const spoken = useRef("");

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );
  const { messages, setMessages, sendMessage, status, error, stop } = useChat({ transport });
  const busy = status === "submitted" || status === "streaming";
  const voice = useVoiceInput(setInput);
  const orderKey = `twiggy:order:${token.slice(-16)}`;

  const toolParts = messages.flatMap((m) => m.parts.filter(isToolUIPart));
  const done = toolParts.filter((p) => p.state === "output-available" || p.state === "output-error");
  const placed = done
    .filter((p) => getToolName(p) === "place_order" && p.state === "output-available")
    .map((p) => unwrap(p.output))
    .filter((r) => !r.isError)
    .at(-1)?.data?.orderId as string | undefined;

  useEffect(() => {
    try { setOrderId(localStorage.getItem(orderKey)); } catch { /* storage unavailable */ }
  }, [orderKey]);
  useEffect(() => {
    if (!placed) return;
    setOrderId(placed);
    try { localStorage.setItem(orderKey, placed); } catch { /* storage unavailable */ }
  }, [placed, orderKey]);

  // Push status updates into the chat, but never while a reply is streaming.
  useEffect(() => {
    if (busy || !updates.length) return;
    setMessages((m) => [
      ...m,
      ...updates.map((text) => ({
        id: crypto.randomUUID(), role: "assistant" as const, parts: [{ type: "text" as const, text }],
      })),
    ]);
    setUpdates([]);
  }, [busy, updates, setMessages]);

  useEffect(() => {
    const last = messages.at(-1);
    if (!readAloud || busy || last?.role !== "assistant" || spoken.current === last.id) return;
    spoken.current = last.id;
    speak(textOf(last));
  }, [messages, busy, readAloud]);

  useEffect(() => {
  bottom.current?.scrollIntoView({ behavior: "smooth" });
}, [messages]);

  function send(text: string) {
    if (!text.trim() || busy) return;
    sendMessage({ text });
    setInput("");
  }

  return (
    <div className="mx-auto flex h-dvh max-w-6xl flex-col gap-3 p-3">
      <header className="flex items-center gap-2">
        <h1 className="mr-auto text-xl font-bold text-orange-600">Twiggy Genie</h1>
        <button className="btn-ghost" onClick={() => { setReadAloud(!readAloud); speechSynthesis?.cancel(); }}>
          {readAloud ? "🔊 Reading aloud" : "🔇 Read replies aloud"}
        </button>
        <button className="btn-ghost" onClick={() => setShowProfile(true)}>Profile</button>
        <button className="btn-ghost" onClick={onLogout}>Log out</button>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-[1fr_300px] max-md:grid-rows-[1fr_auto]">
        <main className="card flex min-h-0 flex-col">
          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {!messages.length && (
              <div className="space-y-2">
                <p className="text-slate-500">What would you like to eat?</p>
                {EXAMPLES.map((e) => <button key={e} className="btn-ghost mr-2" onClick={() => send(e)}>{e}</button>)}
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : ""}>
                <div className={`max-w-[85%] space-y-2 rounded-xl px-3 py-2 text-sm ${m.role === "user" ? "bg-orange-600 text-white" : "bg-slate-100"}`}>
                  {m.parts.map((part, i) => {
                    if (part.type === "text") return <p key={i} className="whitespace-pre-wrap">{part.text}</p>;
                    if (!isToolUIPart(part)) return null;
                    const name = getToolName(part);
                    const result = part.state === "output-available" ? unwrap(part.output) : null;
                    return (
                      <div key={i} className="space-y-1">
                        <ToolTrace name={name} state={part.state} input={part.input}
                          output={result ? part.output : undefined}
                          errorText={part.state === "output-error" ? part.errorText : undefined} />
                        {name === "preview_order" && result && !result.isError && (
                          <div className="card">
                            <CartLines cart={result.data as Cart} />
                            {m.id === messages.at(-1)?.id && !busy && (
                              <button className="btn mt-2" onClick={() => send("yes")}>Yes, place order</button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {status === "submitted" && <p className="text-sm text-slate-400">Genie is thinking…</p>}
            {error && <p className="text-sm text-red-600">{error.message}</p>}
            <div ref={bottom} />
          </div>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <button type="button" aria-label="Voice input" onClick={voice.toggle}
              className={voice.listening ? "btn animate-pulse" : "btn-ghost"}>🎤</button>
            <input className="field" value={input} onChange={(e) => setInput(e.target.value)}
              placeholder={voice.listening ? "Listening…" : "Type in English or Hinglish"} />
            {busy
              ? <button type="button" className="btn-ghost" onClick={() => stop()}>Stop</button>
              : <button className="btn" disabled={!input.trim()}>Send</button>}
          </form>
        </main>
        <div className="overflow-y-auto max-md:max-h-52">
          <Sidebar token={token} orderId={orderId} refreshKey={`${done.length}:${profileVersion}`}
            onStatus={(t) => setUpdates((u) => [...u, t])} />
        </div>
      </div>

      {showProfile && (
        <ProfileDrawer token={token} onClose={() => setShowProfile(false)}
          onSaved={() => setProfileVersion((v) => v + 1)} />
      )}
    </div>
  );
}
