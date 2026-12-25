"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Genie } from "./Genie";
import { Typed } from "./Typed";
import { Profile, ProfileFields, splitList } from "./ProfileFields";

const GREETINGS = [
  "Hi, I am Genie. What is your wish?",
  "Spicy, under ₹300, no peanuts?",
  "Kuch meetha mangwa doon?",
];

export function AuthScreen({ onToken }: { onToken: (t: string) => void }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [profile, setProfile] = useState<Profile>({
    address: "",
    city: "Bengaluru",
    diet: "veg",
    allergens: "",
    budget: 500,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [talking, setTalking] = useState(false);

  async function send(path: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const { token } = await api(path, null, {
        method: "POST",
        body: JSON.stringify(body),
      });
      onToken(token);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh w-full bg-slate-950 lg:grid-cols-[1.35fr_1fr]">
      <section className="grid-bg relative flex flex-col justify-between gap-10 overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950/70 to-slate-950 p-8 text-white lg:p-14">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-500/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />

        <div className="relative flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <Genie size={38} talking />
          <span>
            Twiggy <span className="text-sky-400">Genie</span>
          </span>
        </div>

        <div className="rise relative max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-sky-300">
            AI food ordering over MCP
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight lg:text-6xl">
            Order in one sentence.{" "}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Safely, every time.
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-slate-300">
            Ask in English or Hinglish, from this app or any MCP assistant. Diet and allergen rules are enforced in code.
          </p>
          <dl className="mt-8 flex flex-wrap gap-10">
            {[
              ["120", "restaurants"],
              ["3,000", "dishes"],
              ["6", "cities"],
              ["8", "MCP tools"],
            ].map(([n, label], i) => (
              <div key={label} className="rise" style={{ animationDelay: `${200 + i * 100}ms` }}>
                <dt className="text-3xl font-bold text-sky-300">{n}</dt>
                <dd className="text-sm text-slate-400">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ol className="relative grid gap-3 sm:grid-cols-3">
          {[
            ["01", "Ask", "Say what you want, your budget and your time limit."],
            ["02", "Review", "See an itemised preview with total and ETA."],
            ["03", "Confirm", "Nothing is ordered until you say yes."],
          ].map(([n, title, text], i) => (
            <li
              key={n}
              style={{ animationDelay: `${500 + i * 120}ms` }}
              className="rise rounded-xl border border-sky-400/15 bg-white/5 p-4 backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:border-sky-400/60"
            >
              <span className="text-xs font-bold text-sky-400">{n}</span>
              <p className="mt-1 font-semibold">{title}</p>
              <p className="text-xs text-slate-300/80">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex items-center justify-center bg-slate-50 p-8">
        <div className="rise w-full max-w-sm space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-blue-950/5">
          <div className="flex flex-col items-center text-center">
            <Genie size={124} talking={talking} />
            <p className="mt-2 h-6 text-sm font-medium text-slate-600">
              <Typed lines={GREETINGS} onTalking={setTalking} />
            </p>
          </div>
          <button
            className="btn w-full bg-gradient-to-r from-blue-600 to-sky-500 py-3 text-base text-white shadow-md shadow-blue-600/25 transition hover:brightness-110"
            disabled={busy}
            onClick={() =>
              send("/api/eval/token", { diet: "veg", allergens: [], city: "Bengaluru", budget: 500 })
            }
          >
            Try the live demo
          </button>
          <p className="text-center text-xs text-slate-400">or sign in to your account</p>
          <form
            className="space-y-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              send(
                signup ? "/api/auth/signup" : "/api/auth/login",
                signup
                  ? { email, password, name, ...profile, allergens: splitList(profile.allergens) }
                  : { email, password },
              );
            }}
          >
            {signup && (
              <input
                className="field"
                placeholder="Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
            <input
              className="field"
              type="email"
              placeholder="Email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="field"
              type="password"
              placeholder="Password (8+ characters)"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {signup && <ProfileFields value={profile} onChange={setProfile} />}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button className="btn w-full" disabled={busy}>
              {signup ? "Sign up" : "Log in"}
            </button>
            <button
              type="button"
              className="w-full text-sm font-medium text-blue-700 underline decoration-blue-300 underline-offset-4 hover:text-blue-900"
              onClick={() => setSignup(!signup)}
            >
              {signup ? "I have an account" : "Create an account"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}