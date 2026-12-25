"use client";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart, type UIMessage } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { loadChats, SavedChat, storeChats, upsertChat } from "@/lib/history";
import { Cart, unwrap } from "@/lib/tools";
import { speak, useVoiceInput } from "@/lib/voice";
import { Genie } from "./Genie";
import { ProfileDrawer } from "./ProfileDrawer";
import { Sidebar } from "./Sidebar";
import { CartLines, ToolTrace } from "./ToolTrace";

const EXAMPLES = [
  { title: "Spicy and fast", text: "Order something spicy under ₹300 in 30 minutes, no peanuts" },
  { title: "Hinglish", text: "Kuch light veg lunch mangwa do" },
  { title: "Dessert", text: "A dessert under ₹150" },
  { title: "Healthy", text: "Something healthy and highly rated under ₹350" },
  { title: "Office order", text: "Order 10 Mysore Masala Dosas from restaurant R001" },
  { title: "Test the guardrails", text: "Add a chicken dish to my cart" },
];
const textOf = (m: UIMessage) =>
  m.parts
    .map((p) => (p.type === "text" ? p.text : ""))
    .join(" ")
    .trim();

export function Chat({ token, onLogout }: { token: string; onLogout: () => void }) {
  const [input, setInput] = useState("");
  const [readAloud, setReadAloud] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);
  const [updates, setUpdates] = useState<string[]>([]);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [profile, setProfile] = useState<{
    city: string;
    diet: string;
    allergens: string[];
    budget: number;
  } | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const spoken = useRef("");

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", headers: { Authorization: `Bearer ${token}` } }),
    [token],
  );
  const [session, setSession] = useState<{ id: string; messages: UIMessage[] }>(() => ({
    id: crypto.randomUUID(),
    messages: [],
  }));
  const { messages, setMessages, sendMessage, status, error, stop } = useChat({
    id: session.id,
    messages: session.messages,
    transport,
  });
  const [chats, setChats] = useState<SavedChat[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const historyKey = `twiggy:chats:${token.slice(-16)}`;
  const celebrated = useRef(new Set<string>());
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
    api("/api/auth/profile", token)
      .then(setProfile)
      .catch(() => {});
  }, [token, profileVersion]);

  useEffect(() => {
    try {
      setOrderId(localStorage.getItem(orderKey));
    } catch {
      /* storage unavailable */
    }
  }, [orderKey]);

  function open(chat: SavedChat) {
    stop();
    for (const m of chat.messages) {
      for (const p of m.parts) {
        if (isToolUIPart(p) && getToolName(p) === "place_order" && p.state === "output-available") {
          const id = unwrap(p.output).data?.orderId;
          if (id) celebrated.current.add(id);
        }
      }
    }
    setSession({ id: chat.id, messages: chat.messages });
    setShowHistory(false);
  }

  function newChat() {
    stop();
    setSession({ id: crypto.randomUUID(), messages: [] });
    setInput("");
    setShowHistory(false);
  }

  function removeChat(id: string) {
    setChats(storeChats(historyKey, chats.filter((c) => c.id !== id)));
    if (id === session.id) newChat();
  }

  useEffect(() => {
    const saved = loadChats(historyKey);
    setChats(saved);
    if (saved[0]) open(saved[0]);
  }, [historyKey]);

  useEffect(() => {
    if (!busy && messages.length) setChats(upsertChat(historyKey, session.id, messages));
  }, [messages, busy, historyKey, session.id]);

  useEffect(() => {
    if (!placed || celebrated.current.has(placed)) return;
    setOrderId(placed);
    try {
      localStorage.setItem(orderKey, placed);
    } catch {
      /* storage unavailable */
    }
  }, [placed, orderKey]);

  useEffect(() => {
    if (busy || !updates.length) return;
    setMessages((m) => [
      ...m,
      ...updates.map((text) => ({
        id: crypto.randomUUID(),
        role: "assistant" as const,
        parts: [{ type: "text" as const, text }],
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

  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    if (!readAloud) return setSpeaking(false);
    const timer = setInterval(() => setSpeaking(!!window.speechSynthesis?.speaking), 250);
    return () => clearInterval(timer);
  }, [readAloud]);
  const talking = status === "streaming" || speaking;

  const pills = profile
    ? [
        profile.city,
        profile.diet,
        profile.allergens.length ? `No ${profile.allergens.join(", ")}` : "No allergens",
        `Budget ₹${profile.budget}`,
      ]
    : [];

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-sky-50/40 to-blue-50/40">
      <header className="flex flex-wrap items-center gap-2 border-b border-sky-100 bg-white/90 px-5 py-3 backdrop-blur">
        <h1 className="mr-3 flex items-center gap-2 text-lg font-bold tracking-tight">
          <Genie size={36} talking={talking} />
          <span>
            Twiggy <span className="text-blue-600">Genie</span>
          </span>
        </h1>
        <div className="mr-auto flex flex-wrap gap-1.5" aria-label="Active guardrails">
          {pills.map((p) => (
            <span
              key={p}
              className="rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-xs font-medium capitalize text-sky-900"
            >
              {p}
            </span>
          ))}
        </div>
        <button className="btn bg-blue-600 text-white hover:bg-blue-700" onClick={newChat}>
          New chat
        </button>
        <button className="btn-ghost" onClick={() => setShowHistory(true)}>
          History
        </button>
        <button
          className="btn-ghost"
          onClick={() => {
            setReadAloud(!readAloud);
            window.speechSynthesis?.cancel();
          }}
        >
          {readAloud ? "Voice on" : "Voice off"}
        </button>
        <button className="btn-ghost" onClick={() => setShowProfile(true)}>
          Profile
        </button>
        <button className="btn-ghost" onClick={onLogout}>
          Log out
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_360px] md:grid-rows-1">
        <main className="flex min-h-0 flex-col">
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <div className="mx-auto max-w-4xl space-y-4">
              {!messages.length && (
                <div className="space-y-8 pt-6">
                  <div className="rise flex flex-col items-center gap-3 text-center">
                    <Genie size={136} talking />
                    <h2 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                      What would you like to eat?
                    </h2>
                    <p className="max-w-md text-sm text-slate-500">
                      Type or speak in English or Hinglish. Your diet and allergens are checked before anything reaches the cart.
                    </p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {EXAMPLES.map((e, n) => (
                      <button
                        key={e.title}
                        onClick={() => send(e.text)}
                        style={{ animationDelay: `${150 + n * 70}ms` }}
                        className="tile rise group rounded-2xl border border-slate-200/90 bg-white/90 p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md hover:shadow-sky-900/5"
                      >
                        <span className="flex justify-between text-sm font-semibold text-slate-900">
                          {e.title}
                          <span className="text-blue-600 transition group-hover:translate-x-1">→</span>
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">{e.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rise flex ${m.role === "user" ? "justify-end" : "justify-start gap-2.5"}`}
                >
                  {m.role !== "user" && (
                    <Genie size={38} talking={talking && m.id === messages.at(-1)?.id} />
                  )}
                  <div
                    className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                      m.role === "user"
                        ? "bg-gradient-to-r from-blue-600 to-sky-600 text-white"
                        : "border border-sky-100 bg-white text-slate-900"
                    }`}
                  >
                    {m.parts.map((part, i) => {
                      if (part.type === "text")
                        return (
                          <p key={i} className="whitespace-pre-wrap leading-relaxed">
                            {part.text}
                          </p>
                        );
                      if (!isToolUIPart(part)) return null;
                      const name = getToolName(part);
                      const result = part.state === "output-available" ? unwrap(part.output) : null;
                      const preview =
                        name === "preview_order" && result && !result.isError
                          ? (result.data as Cart & {
                              requiresHighValueConfirmation: boolean;
                              deliveryAddress: string;
                            })
                          : null;
                      return (
                        <div key={i} className="space-y-2">
                          <ToolTrace
                            name={name}
                            state={part.state}
                            input={part.input}
                            output={result ? part.output : undefined}
                            errorText={part.state === "output-error" ? part.errorText : undefined}
                          />
                          {preview && (
                            <div
                              className={`rise w-80 max-w-full rounded-xl border bg-white p-4 shadow-lg shadow-blue-950/10 ${
                                preview.requiresHighValueConfirmation ? "border-red-400" : "border-sky-200"
                              }`}
                            >
                              <p className="text-center text-xs font-bold uppercase tracking-widest text-blue-700">
                                Order preview
                              </p>
                              <p className="mb-2 text-center text-xs text-slate-500">
                                Deliver to {preview.deliveryAddress}
                              </p>
                              {preview.requiresHighValueConfirmation && (
                                <p
                                  role="alert"
                                  className="mb-2 rounded-lg bg-red-100 p-2 text-xs font-semibold text-red-800"
                                >
                                  High-value order: above ₹2,000. You will be asked to confirm twice.
                                </p>
                              )}
                              <CartLines cart={preview} />
                              {m.id === messages.at(-1)?.id && !busy && (
                                <button
                                  className="btn mt-3 w-full bg-blue-600 text-white hover:bg-blue-700"
                                  onClick={() => send("yes")}
                                >
                                  {preview.requiresHighValueConfirmation
                                    ? "Yes, continue"
                                    : "Yes, place order"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {status === "submitted" && (
                <div
                  role="status"
                  aria-label="Genie is thinking"
                  className="rise ml-12 flex w-fit gap-1.5 rounded-2xl border border-sky-200 bg-white px-4 py-3 shadow-sm"
                >
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="dot bg-blue-500"
                      style={{ animationDelay: `${d * 0.15}s` }}
                    />
                  ))}
                </div>
              )}
              {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-sm text-red-700">
                  {error.message}
                </p>
              )}
              <div ref={bottom} />
            </div>
          </div>

          <form
            className="border-t border-sky-100 bg-white/95 p-3 backdrop-blur"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <div className="mx-auto flex max-w-4xl gap-2">
              <button
                type="button"
                aria-label="Voice input"
                onClick={voice.toggle}
                className={
                  voice.listening
                    ? "btn animate-pulse bg-sky-600 text-white"
                    : "btn-ghost"
                }
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
              </button>
              <input
                className="field"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={voice.listening ? "Listening…" : "Type in English or Hinglish"}
              />
              {busy ? (
                <button type="button" className="btn-ghost" onClick={() => stop()}>
                  Stop
                </button>
              ) : (
                <button className="btn bg-blue-600 text-white hover:bg-blue-700" disabled={!input.trim()}>
                  Send
                </button>
              )}
            </div>
          </form>
        </main>

        <div className="max-h-56 overflow-y-auto border-t border-sky-100 bg-white/60 p-3 backdrop-blur md:max-h-none md:border-l md:border-t-0">
          <Sidebar
            token={token}
            orderId={orderId}
            refreshKey={`${done.length}:${profileVersion}`}
            onStatus={(t) => setUpdates((u) => [...u, t])}
          />
          <section className="mt-3 rounded-2xl bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 p-4 text-sm text-white shadow-md">
            <h2 className="mb-2 font-semibold text-sky-300">Safety guarantees</h2>
            <ul className="space-y-1.5 text-xs text-slate-200">
              <li>✓ Allergens blocked in code</li>
              <li>✓ Your diet is always enforced</li>
              <li>✓ Nothing is ordered without your yes</li>
              <li>✓ Above ₹2,000 asks twice</li>
              <li>✓ Hidden instructions in menus ignored</li>
            </ul>
          </section>
        </div>
      </div>

      {showHistory && (
        <div className="fixed inset-0 z-20 bg-slate-950/40 backdrop-blur-xs" onClick={() => setShowHistory(false)}>
          <div
            className="rise flex h-full w-80 flex-col gap-2 overflow-y-auto bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-semibold text-slate-900">Your chats</h2>
            <button className="btn bg-blue-600 text-white hover:bg-blue-700" onClick={newChat}>
              New chat
            </button>
            {!chats.length && <p className="text-sm text-slate-500">No saved chats yet.</p>}
            {chats.map((c) => (
              <div
                key={c.id}
                className={`flex items-center gap-2 rounded-xl border p-2.5 transition ${
                  c.id === session.id
                    ? "border-blue-400 bg-sky-50"
                    : "border-slate-200 hover:border-sky-200"
                }`}
              >
                <button className="min-w-0 flex-1 text-left" onClick={() => open(c)}>
                  <span className="block truncate text-sm font-medium text-slate-900">{c.title}</span>
                  <span className="text-xs text-slate-400">
                    {new Date(c.updatedAt).toLocaleString()}
                  </span>
                </button>
                <button
                  aria-label={`Delete chat ${c.title}`}
                  className="rounded-md px-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  onClick={() => removeChat(c.id)}
                >
                  ✕
                </button>
              </div>
            ))}
            <p className="text-xs text-slate-400">
              Saved in this browser. Your cart is shared across chats.
            </p>
          </div>
        </div>
      )}

      {showProfile && (
        <ProfileDrawer
          token={token}
          onClose={() => setShowProfile(false)}
          onSaved={() => setProfileVersion((v) => v + 1)}
        />
      )}
    </div>
  );
}