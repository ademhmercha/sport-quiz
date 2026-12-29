"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/components/LangProvider";
import { normalizeName } from "@/lib/text";
import type { Classe } from "@/lib/types";

type Props = {
  userId: string;
  hasPin: boolean;
  classes: Classe[];
};

function subscribeDate() {
  return () => {};
}

function getTodaySnapshot() {
  return new Date().toISOString().slice(0, 10);
}

function getServerDateSnapshot() {
  return "";
}

export default function StartClient({ userId, hasPin: initialHasPin, classes }: Props) {
  const { t, lang } = useLang();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const today = useSyncExternalStore(subscribeDate, getTodaySnapshot, getServerDateSnapshot);
  const [hasPin, setHasPin] = useState(initialHasPin);
  const [nomClasse, setNomClasse] = useState("");
  const [chosenDate, setChosenDate] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dateSeance = chosenDate || today;

  async function start(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const nom = nomClasse.trim();
    if (!nom || !dateSeance || !pin) {
      setError(lang === "ar" ? "اكمل كل الخانات" : "Remplis tous les champs.");
      return;
    }
    setBusy(true);

    const existing = classes.find((c) => normalizeName(c.nom) === normalizeName(nom));
    let classeId = existing?.id;
    if (!classeId) {
      const { data, error: err } = await supabase
        .from("classes")
        .insert({ prof_id: userId, nom })
        .select("id")
        .single();
      if (err) {
        setBusy(false);
        setError(err.message);
        return;
      }
      classeId = data.id;
    }

    const { data: seance, error: seanceErr } = await supabase
      .from("seances")
      .insert({ prof_id: userId, classe_id: classeId, date_seance: dateSeance })
      .select("id")
      .single();
    if (seanceErr) {
      setBusy(false);
      setError(seanceErr.message);
      return;
    }

    if (!hasPin) {
      const pinRes = await fetch("/api/pin/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (!pinRes.ok) {
        const body = await pinRes.json();
        setBusy(false);
        setError(body.error ?? t.error);
        return;
      }
      setHasPin(true);
    }

    const startRes = await fetch("/api/mode/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, seance_id: seance.id }),
    });
    setBusy(false);
    if (!startRes.ok) {
      const body = await startRes.json();
      setError(body.error ?? t.error);
      return;
    }

    router.push("/eleve");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm font-extrabold uppercase tracking-wider text-neutral-600">
          {t.appName}
        </p>
        <h1 className="mt-1 text-2xl font-black leading-tight sm:text-4xl">{t.startTitle}</h1>
        <p className="mt-2 max-w-lg text-base font-semibold text-neutral-800">{t.startIntro}</p>
      </div>

      <form
        onSubmit={start}
        className="flex flex-col gap-5 rounded-3xl border-2 border-black bg-white p-5 shadow-[5px_5px_0_#000] sm:p-7"
      >
        <label className="flex flex-col gap-2 text-lg font-extrabold">
          <span className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-black text-sm text-white">
              1
            </span>
            {t.className}
          </span>
          <input
            list="classes-connues"
            required
            autoComplete="off"
            value={nomClasse}
            onChange={(e) => setNomClasse(e.target.value)}
            placeholder={lang === "ar" ? "مثال: 3ème ب" : "Ex. : 3ème B"}
            className="min-h-16 rounded-2xl border-2 border-black bg-[#FAFAF8] px-4 text-xl font-bold outline-none focus:border-4 focus:bg-white"
          />
        </label>
        <datalist id="classes-connues">
          {classes.map((c) => (
            <option key={c.id} value={c.nom} />
          ))}
        </datalist>

        <label className="flex flex-col gap-2 text-lg font-extrabold">
          <span className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-black text-sm text-white">
              2
            </span>
            {t.date}
          </span>
          <input
            type="date"
            required
            value={dateSeance}
            onChange={(e) => setChosenDate(e.target.value)}
            className="min-h-16 rounded-2xl border-2 border-black bg-[#FAFAF8] px-4 text-xl font-bold outline-none focus:border-4 focus:bg-white"
          />
        </label>

        <label className="flex flex-col gap-2 text-lg font-extrabold">
          <span className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-black text-sm text-white">
              3
            </span>
            {hasPin ? t.pinHint : t.firstPin}
          </span>
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,8}"
            required
            autoComplete="off"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            className="min-h-16 rounded-2xl border-2 border-black bg-[#FAFAF8] px-4 text-2xl font-extrabold tracking-widest outline-none focus:border-4 focus:bg-white"
          />
        </label>

        {error && (
          <p className="rounded-2xl border-2 border-red-700 bg-red-50 p-3 font-bold text-red-900">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="min-h-18 rounded-2xl border-2 border-black bg-black text-xl font-extrabold text-white shadow-[4px_4px_0_#555] transition-transform active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-50"
        >
          {busy ? "…" : t.startConfirm}
        </button>
      </form>
    </div>
  );
}
