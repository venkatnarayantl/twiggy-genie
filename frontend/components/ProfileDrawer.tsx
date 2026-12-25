"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Profile, ProfileFields, splitList } from "./ProfileFields";

export function ProfileDrawer({
  token,
  onClose,
  onSaved,
}: {
  token: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/auth/profile", token)
      .then((p) => setProfile({ ...p, allergens: p.allergens.join(", ") }))
      .catch((e) => setError(e.message));
  }, [token]);

  async function save() {
    if (!profile) return;
    const { name, address, city, diet, allergens, budget } = profile;
    try {
      await api("/api/auth/profile", token, {
        method: "PATCH",
        body: JSON.stringify({ name, address, city, diet, allergens: splitList(allergens), budget }),
      });
      onSaved();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div
      className="fixed inset-0 z-30 flex justify-end bg-slate-950/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="rise flex h-full w-80 flex-col gap-3 overflow-y-auto border-l border-sky-100 bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-base font-bold text-slate-900">Profile & Guardrails</h2>
        {profile && <ProfileFields value={profile} onChange={setProfile} />}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="mt-auto flex gap-2 pt-2">
          <button
            className="btn flex-1 bg-blue-600 text-white hover:bg-blue-700"
            onClick={save}
            disabled={!profile}
          >
            Save
          </button>
          <button className="btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}