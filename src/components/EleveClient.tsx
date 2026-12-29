"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/components/LangProvider";
import { QUESTIONS, Q6_DETAIL_QUESTION, type Answers } from "@/lib/questionnaire";
import { normalizeName } from "@/lib/text";
import { flushPending, makeLocalId, readPending, savePending, usePending } from "@/lib/pending";

type Props = {
  seanceId: string;
  dateSeance: string;
  classeNom: string;
  eleves: { id: string; nom: string; prenom: string }[];
  answeredIds: string[];
};

type Stage = "identity" | "quiz" | "thanks";

export default function EleveClient({ seanceId, dateSeance, classeNom, eleves, answeredIds }: Props) {
  const { t, lang, setLang } = useLang();
  const router = useRouter();
  const pending = usePending();
  const [stage, setStage] = useState<Stage>("identity");
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [detail, setDetail] = useState("");
  const [showDetail, setShowDetail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedOffline, setSavedOffline] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [exitPin, setExitPin] = useState("");
  const [exitError, setExitError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lockedRef = useRef(true);

  useEffect(() => {
    window.history.pushState({ eleveLocked: true }, "", window.location.href);
    function onPopState() {
      if (lockedRef.current) {
        window.history.pushState({ eleveLocked: true }, "", window.location.href);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const retry = () => {
      void flushPending();
    };
    retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);

  const answeredSet = useMemo(() => new Set(answeredIds), [answeredIds]);

  const suggestions = useMemo(() => {
    const n = normalizeName(nom);
    const p = normalizeName(prenom);
    return eleves
      .filter((e) => {
        const en = normalizeName(e.nom);
        const ep = normalizeName(e.prenom);
        if (!n && !p) return !answeredSet.has(e.id);
        return (!n || en.includes(n)) && (!p || ep.includes(p));
      })
      .slice(0, 8);
  }, [eleves, nom, prenom, answeredSet]);

  function resetForm() {
    setNom("");
    setPrenom("");
    setAnswers({});
    setDetail("");
    setQIndex(0);
    setShowDetail(false);
    setSavedOffline(false);
    setError(null);
    setStage("identity");
  }

  async function sendAnswer(payload: {
    localId: string;
    seance_id: string;
    nom: string;
    prenom: string;
    reponses: Record<string, string | null | undefined>;
  }) {
    try {
      const res = await fetch("/api/reponses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) return true;
    } catch {
    }
    savePending([...readPending(), payload]);
    return false;
  }

  async function finish(detailOverride?: string) {
    setSubmitting(true);
    setError(null);
    const payload = {
      localId: makeLocalId(),
      seance_id: seanceId,
      nom: nom.trim(),
      prenom: prenom.trim(),
      reponses: {
        ...answers,
        q6_detail: detailOverride ?? (detail.trim() || null),
      },
    };
    const ok = await sendAnswer(payload);
    setSavedOffline(!ok);
    setSubmitting(false);
    setStage("thanks");
    window.setTimeout(resetForm, 2600);
  }

  function chooseOption(code: string) {
    const question = QUESTIONS[qIndex];
    const next = { ...answers, [question.id]: code };
    setAnswers(next);
    if (question.id === "q6_difficulte") {
      if (code === "aucune") {
        setDetail("");
        void finish("");
      } else {
        setShowDetail(true);
      }
      return;
    }
    setQIndex((i) => i + 1);
  }

  async function confirmExit(e: FormEvent) {
    e.preventDefault();
    setExitError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/mode/exit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: exitPin }),
      });
      if (!res.ok) {
        const body = await res.json();
        setExitError(body.error ?? t.error);
        return;
      }
      lockedRef.current = false;
      router.push("/dashboard");
      router.refresh();
    } catch {
      setExitError(t.error);
    } finally {
      setSubmitting(false);
    }
  }

  const question = QUESTIONS[qIndex];

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col gap-4 bg-[#F5F5F2] p-4 sm:p-6">
      <header className="flex items-center justify-between gap-2 rounded-2xl border-2 border-black bg-white p-3 shadow-[4px_4px_0_#000]">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-black">{t.appName}</h1>
          <p className="truncate text-sm font-bold text-neutral-700">
            {classeNom} · {dateSeance}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
          className="min-h-12 shrink-0 rounded-xl border-2 border-black px-3 text-sm font-extrabold active:bg-black active:text-white"
        >
          {t.langSwitch}
        </button>
      </header>

      {pending.length > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-black bg-amber-100 p-2 text-sm font-extrabold">
          <span>{t.offlineBanner}</span>
          <button
            type="button"
            onClick={() => void flushPending()}
            className="min-h-11 shrink-0 rounded-lg border-2 border-black bg-black px-3 text-white"
          >
            {t.retrySend} ({pending.length})
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-xl border-2 border-red-700 bg-red-50 p-3 font-bold text-red-900">{error}</p>
      )}

      {stage === "identity" && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-black">{lang === "ar" ? "الاسم واللقب" : "Nom et prénom"}</h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!nom.trim() || !prenom.trim()) return;
              setQIndex(0);
              setAnswers({});
              setDetail("");
              setShowDetail(false);
              setStage("quiz");
            }}
            className="flex flex-col gap-3 rounded-2xl border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]"
          >
            <label className="flex flex-col gap-1 text-lg font-extrabold">
              {t.lastName}
              <input
                list="eleves-nom"
                required
                autoComplete="off"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="min-h-16 rounded-xl border-2 border-black bg-white px-3 text-xl font-bold"
              />
            </label>
            <datalist id="eleves-nom">
              {eleves.map((e) => (
                <option key={e.id} value={e.nom} />
              ))}
            </datalist>

            <label className="flex flex-col gap-1 text-lg font-extrabold">
              {t.firstName}
              <input
                required
                autoComplete="off"
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                className="min-h-16 rounded-xl border-2 border-black bg-white px-3 text-xl font-bold"
              />
            </label>

            <button
              type="submit"
              className="min-h-16 rounded-xl border-2 border-black bg-black text-xl font-extrabold text-white active:bg-neutral-800"
            >
              {t.send}
            </button>
          </form>

          {suggestions.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-extrabold">{t.suggest}</h3>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => {
                      setNom(e.nom);
                      setPrenom(e.prenom);
                    }}
                    className="min-h-12 rounded-xl border-2 border-black bg-white px-3 text-base font-extrabold active:bg-black active:text-white"
                  >
                    {e.nom} {e.prenom}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {stage === "quiz" && !showDetail && (
        <section className="flex flex-1 flex-col gap-4">
          <div className="flex items-center justify-between text-sm font-extrabold">
            <span>
              {qIndex + 1} / {QUESTIONS.length}
            </span>
            <span className="truncate">
              {nom} {prenom}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border-2 border-black">
            <div
              className="h-full bg-black"
              style={{ width: `${((qIndex + 1) / QUESTIONS.length) * 100}%` }}
            />
          </div>

          <h2 className="text-2xl font-black leading-snug">{lang === "ar" ? question.ar : question.fr}</h2>
          {lang === "ar" ? (
            <p className="text-base font-semibold leading-relaxed">{question.fr}</p>
          ) : (
            <p className="text-base font-semibold leading-relaxed" dir="rtl">
              {question.ar}
            </p>
          )}

          <div className="flex flex-col gap-3">
            {question.options.map((option) => (
              <button
                key={option.code}
                type="button"
                onClick={() => chooseOption(option.code)}
                className="flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-black bg-white px-4 py-3 text-center shadow-[3px_3px_0_#000] transition-transform active:translate-x-0.5 active:translate-y-0.5 active:bg-black active:text-white"
              >
                <span className="text-xl font-black leading-tight">
                  {lang === "ar" ? option.ar : option.fr}
                </span>
                <span className="text-sm font-bold opacity-80" dir={lang === "ar" ? "ltr" : "rtl"}>
                  {lang === "ar" ? option.fr : option.ar}
                </span>
              </button>
            ))}
          </div>

          {qIndex > 0 && (
            <button
              type="button"
              onClick={() => setQIndex((i) => i - 1)}
              className="mt-auto min-h-14 rounded-xl border-2 border-black font-extrabold"
            >
              {t.back}
            </button>
          )}
        </section>
      )}

      {stage === "quiz" && showDetail && (
        <section className="flex flex-1 flex-col gap-4">
          <h2 className="text-2xl font-black leading-snug">
            {lang === "ar" ? Q6_DETAIL_QUESTION.ar : Q6_DETAIL_QUESTION.fr}
          </h2>
          <textarea
            rows={4}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            className="min-h-32 rounded-2xl border-2 border-black bg-white p-3 text-lg font-bold"
          />
          <button
            type="button"
            disabled={submitting}
            onClick={() => void finish()}
            className="min-h-16 rounded-xl border-2 border-black bg-black text-xl font-extrabold text-white disabled:opacity-50"
          >
            {submitting ? t.sending : t.send}
          </button>
          <button
            type="button"
            onClick={() => void finish()}
            disabled={submitting}
            className="min-h-12 rounded-xl border-2 border-black font-extrabold"
          >
            {t.skip}
          </button>
        </section>
      )}

      {stage === "thanks" && (
        <section className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <div className="rounded-3xl border-2 border-black bg-white p-8 shadow-[5px_5px_0_#000]">
            <p className="text-4xl font-black">{t.thanks}</p>
            <p className="mt-3 text-4xl font-black" dir="rtl">
              {t.thanksAr}
            </p>
          </div>
          {savedOffline && <p className="font-bold">{t.savedOffline}</p>}
          <button
            type="button"
            onClick={resetForm}
            className="min-h-16 w-full rounded-xl border-2 border-black bg-black text-xl font-extrabold text-white"
          >
            {t.nextStudent}
          </button>
        </section>
      )}

      <footer className="mt-auto pt-4 text-center">
        <button
          type="button"
          onClick={() => {
            setExitOpen(true);
            setExitPin("");
            setExitError(null);
          }}
          className="min-h-12 rounded-xl border-2 border-black px-4 text-sm font-bold text-neutral-700"
        >
          {t.exitStudentMode}
        </button>
      </footer>

      {exitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={confirmExit}
            className="flex max-h-[90dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-black bg-white p-5 shadow-[5px_5px_0_#000]"
          >
            <h2 className="text-2xl font-extrabold">{t.pin}</h2>
            {exitError && (
              <p className="rounded-lg border-2 border-red-700 p-2 font-bold text-red-800">{exitError}</p>
            )}
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              required
              value={exitPin}
              onChange={(e) => setExitPin(e.target.value)}
              className="min-h-16 rounded-xl border-2 border-black px-4 text-2xl font-extrabold tracking-widest"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-16 rounded-xl border-2 border-black bg-black text-xl font-extrabold text-white"
            >
              {t.exit}
            </button>
            <button
              type="button"
              onClick={() => setExitOpen(false)}
              className="min-h-12 font-bold underline"
            >
              {t.cancel}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
