"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { Profile, ProfileFields, splitList } from "./ProfileFields";

export function AuthScreen({ onToken }: { onToken: (t: string) => void }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [profile, setProfile] = useState<Profile>({ address: "", city: "Bengaluru", diet: "veg", allergens: "", budget: 500 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(path: string, body: object) {
    setBusy(true);
    setError("");
    try {
      const { token } = await api(path, null, { method: "POST", body: JSON.stringify(body) });
      onToken(token);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-sm space-y-3 p-6">
      <h1 className="text-2xl font-bold text-orange-600">Twiggy Genie</h1>
      <button className="btn w-full" disabled={busy}
        onClick={() => send("/api/eval/token", { diet: "veg", allergens: [], city: "Bengaluru", budget: 500 })}>
        Quick Demo User
      </button>
      <form className="card space-y-2" onSubmit={(e) => {
        e.preventDefault();
        send(signup ? "/api/auth/signup" : "/api/auth/login",
          signup ? { email, password, name, ...profile, allergens: splitList(profile.allergens) } : { email, password });
      }}>
        {signup && <input className="field" placeholder="Name" required value={name} onChange={(e) => setName(e.target.value)} />}
        <input className="field" type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" type="password" placeholder="Password (8+ characters)" required minLength={8}
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {signup && <ProfileFields value={profile} onChange={setProfile} />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={busy}>{signup ? "Sign up" : "Log in"}</button>
        <button type="button" className="w-full text-sm text-orange-700 underline" onClick={() => setSignup(!signup)}>
          {signup ? "I have an account" : "Create an account"}
        </button>
      </form>
    </main>
  );
}
