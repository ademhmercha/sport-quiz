"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/components/LangProvider";
import { QUESTIONS, labelFor } from "@/lib/questionnaire";
import type { Classe, Eleve, Reponse, Seance } from "@/lib/types";
import { normalizeName } from "@/lib/text";
import { flushPending, usePending } from "@/lib/pending";

type Tab = "classes" | "history" | "students" | "settings" | "account";

type Props = {
  userId: string;
  initialTab: Tab;
  initialClassId: string;
  email: string;
  hasPin: boolean;
  classes: Classe[];
  eleves: Eleve[];
  seances: Seance[];
  reponses: Reponse[];
};

const CARD = "rounded-2xl border-2 border-black bg-white shadow-[4px_4px_0_#000]";
const INPUT =
  "min-h-14 w-full rounded-xl border-2 border-black bg-[#FAFAF8] px-3 text-lg font-bold outline-none focus:border-4 focus:bg-white";
const BTN_DARK =
  "min-h-13 rounded-xl border-2 border-black bg-black font-extrabold text-white active:bg-neutral-800 disabled:opacity-50";
const BTN_LIGHT =
  "min-h-12 rounded-xl border-2 border-black bg-white px-3 text-sm font-extrabold active:bg-black active:text-white";

export default function DashboardClient(props: Props) {
  const { t, lang } = useLang();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const pending = usePending();

  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");
  const tab: Tab =
    paramTab === "classes" ||
    paramTab === "history" ||
    paramTab === "students" ||
    paramTab === "settings" ||
    paramTab === "account"
      ? paramTab
      : props.initialTab;
  const [historyClassId, setHistoryClassId] = useState(
    props.initialClassId || props.classes[0]?.id || ""
  );
  const [newClassName, setNewClassName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newPin, setNewPin] = useState("");
  const [pinSaved, setPinSaved] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [renaming, setRenaming] = useState<Classe | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [editing, setEditing] = useState<Eleve | null>(null);
  const [editNom, setEditNom] = useState("");
  const [editPrenom, setEditPrenom] = useState("");
  const [merging, setMerging] = useState<Eleve | null>(null);
  const [mergeTarget, setMergeTarget] = useState("");
  const [expandedSeance, setExpandedSeance] = useState<string | null>(null);

  const activeHistoryClassId = historyClassId || props.classes[0]?.id || "";

  useEffect(() => {
    const retry = () => {
      void flushPending().then((count) => {
        if (count > 0) router.refresh();
      });
    };
    retry();
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [router]);

  function fail(err: { message?: string }) {
    setError(err.message ?? t.error);
    setNotice(null);
  }

  async function createClass(e: FormEvent) {
    e.preventDefault();
    const nom = newClassName.trim();
    if (!nom) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: err } = await supabase
      .from("classes")
      .insert({ prof_id: props.userId, nom });
    setBusy(false);
    if (err) return fail(err);
    setNewClassName("");
    setNotice(lang === "ar" ? "تم إنشاء القسم" : "Classe créée");
    router.refresh();
  }

  async function saveRename(e: FormEvent) {
    e.preventDefault();
    if (!renaming) return;
    const nom = renameValue.trim();
    if (!nom) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from("classes").update({ nom }).eq("id", renaming.id);
    setBusy(false);
    if (err) return fail(err);
    setRenaming(null);
    router.refresh();
  }

  async function deleteClass(classe: Classe) {
    if (!window.confirm(t.deleteClassConfirm)) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from("classes").delete().eq("id", classe.id);
    setBusy(false);
    if (err) return fail(err);
    if (activeHistoryClassId === classe.id) setHistoryClassId("");
    router.refresh();
  }

  async function savePin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setPinSaved(false);
    setBusy(true);
    const res = await fetch("/api/pin/set", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: newPin }),
    });
    setBusy(false);
    if (!res.ok) {
      const body = await res.json();
      setError(body.error ?? t.error);
      return;
    }
    setNewPin("");
    setPinSaved(true);
    router.refresh();
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setPasswordSaved(false);
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (err) return fail(err);
    setNewPassword("");
    setPasswordSaved(true);
  }

  function openEdit(eleve: Eleve) {
    setEditing(eleve);
    setEditNom(eleve.nom);
    setEditPrenom(eleve.prenom);
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const nom = editNom.trim();
    const prenom = editPrenom.trim();
    if (!nom || !prenom) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase
      .from("eleves")
      .update({ nom, prenom, nom_norm: normalizeName(nom), prenom_norm: normalizeName(prenom) })
      .eq("id", editing.id);
    setBusy(false);
    if (err) return fail(err);
    setEditing(null);
    router.refresh();
  }

  async function confirmMerge(e: FormEvent) {
    e.preventDefault();
    if (!merging || !mergeTarget) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.rpc("fusionner_eleves", {
      p_source_id: merging.id,
      p_cible_id: mergeTarget,
    });
    setBusy(false);
    if (err) return fail(err);
    setMerging(null);
    setMergeTarget("");
    router.refresh();
  }

  async function deleteReponse(id: string) {
    if (!window.confirm(t.deleteConfirm)) return;
    setBusy(true);
    const { error: err } = await supabase.from("reponses").delete().eq("id", id);
    setBusy(false);
    if (err) return fail(err);
    router.refresh();
  }

  const classSeances = useMemo(
    () => props.seances.filter((s) => s.classe_id === activeHistoryClassId),
    [props.seances, activeHistoryClassId]
  );
  const classEleves = useMemo(
    () => props.eleves.filter((e) => e.classe_id === activeHistoryClassId),
    [props.eleves, activeHistoryClassId]
  );

  const titles: Record<Tab, { title: string; intro: string }> = {
    classes: { title: t.classes, intro: t.classesIntro },
    history: { title: t.history, intro: t.historyIntro },
    students: { title: t.students, intro: t.chooseClass },
    settings: { title: t.settings, intro: t.pinNew },
    account: { title: t.account, intro: t.accountIntro },
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-black leading-tight">{titles[tab].title}</h1>
        <p className="mt-1 text-base font-semibold text-neutral-700">{titles[tab].intro}</p>
      </div>

      {error && (
        <p className="rounded-2xl border-2 border-red-700 bg-red-50 p-3 font-bold text-red-900">{error}</p>
      )}
      {notice && (
        <p className="rounded-2xl border-2 border-black bg-green-100 p-3 font-bold">{notice}</p>
      )}

      {pending.length > 0 && (
        <div className={`${CARD} flex flex-col gap-2 bg-amber-100 p-4 font-bold`}>
          <span>
            {t.pending}: {pending.length}
          </span>
          <button
            type="button"
            onClick={() => void flushPending().then(() => router.refresh())}
            className={BTN_DARK}
          >
            {t.retrySend}
          </button>
        </div>
      )}

      {tab === "classes" && (
        <section className="flex flex-col gap-5">
          <form onSubmit={createClass} className={`${CARD} flex flex-col gap-3 p-4`}>
            <h2 className="text-xl font-extrabold">{t.createClass}</h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder={t.className}
                className={INPUT}
              />
              <button type="submit" disabled={busy} className={`${BTN_DARK} shrink-0 px-6`}>
                {t.create}
              </button>
            </div>
          </form>

          {props.classes.length === 0 && <p className="font-bold">{t.classEmpty}</p>}

          {props.classes.map((c) => {
            const nbEleves = props.eleves.filter((e) => e.classe_id === c.id).length;
            const nbSeances = props.seances.filter((s) => s.classe_id === c.id).length;
            return (
              <div key={c.id} className={`${CARD} flex flex-col gap-3 p-4`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xl font-black">{c.nom}</h3>
                  <div className="flex gap-2 text-sm font-bold">
                    <span className="rounded-lg border-2 border-black bg-neutral-100 px-2 py-1">
                      {nbEleves} {t.elevesCount}
                    </span>
                    <span className="rounded-lg border-2 border-black bg-neutral-100 px-2 py-1">
                      {nbSeances} {t.seancesCount}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => router.push(`/gestion?tab=history&classe=${c.id}`)}
                    className={BTN_LIGHT}
                  >
                    {t.viewSessions}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenaming(c);
                      setRenameValue(c.nom);
                    }}
                    className={BTN_LIGHT}
                  >
                    {t.renameClass}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteClass(c)}
                    disabled={busy}
                    className="min-h-12 rounded-xl border-2 border-red-700 px-3 text-sm font-extrabold text-red-800"
                  >
                    {t.deleteClass}
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {tab === "history" && (
        <section className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 font-bold">
            {t.chooseClass}
            <select
              value={activeHistoryClassId}
              onChange={(e) => {
                setHistoryClassId(e.target.value);
                setExpandedSeance(null);
              }}
              className={INPUT}
            >
              {props.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          </label>

          <h2 className="text-xl font-extrabold">{t.sessions}</h2>
          {classSeances.length === 0 && <p className="font-bold">{t.noSession}</p>}

          {classSeances.map((s) => {
            const rep = props.reponses.filter((r) => r.seance_id === s.id);
            const ids = new Set(rep.map((r) => r.eleve_id));
            const answered = classEleves.filter((e) => ids.has(e.id));
            const open = expandedSeance === s.id;
            return (
              <div key={s.id} className={CARD}>
                <button
                  type="button"
                  onClick={() => setExpandedSeance(open ? null : s.id)}
                  className="flex min-h-14 w-full items-center justify-between gap-2 p-4 text-left font-extrabold"
                >
                  <span className="text-lg">{s.date_seance}</span>
                  <span className="text-sm">
                    {rep.length} {t.answers}
                  </span>
                </button>

                {open && (
                  <div className="flex flex-col gap-3 border-t-2 border-black p-4">
                    {answered.length === 0 && <p className="font-bold">{t.noSession}</p>}
                    {answered.map((e) => {
                      const r = rep.find((x) => x.eleve_id === e.id)!;
                      return (
                        <div key={e.id} className="rounded-xl border-2 border-black p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-lg font-extrabold">
                              {e.nom} {e.prenom}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteReponse(r.id)}
                              disabled={busy}
                              className="min-h-11 rounded-lg border-2 border-red-700 px-3 text-sm font-extrabold text-red-800"
                            >
                              {t.deleteAnswer}
                            </button>
                          </div>
                          <div className="mt-2 flex flex-col gap-1 text-sm font-semibold">
                            {QUESTIONS.map((q) => (
                              <div key={q.id}>
                                <span className="font-extrabold">{q.fr} : </span>
                                {labelFor(q.id, r[q.id], lang)}
                              </div>
                            ))}
                            {r.q6_detail && (
                              <div>
                                <span className="font-extrabold">{t.more} : </span>
                                {r.q6_detail}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {tab === "students" && (
        <section className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 font-bold">
            {t.chooseClass}
            <select
              value={activeHistoryClassId}
              onChange={(e) => setHistoryClassId(e.target.value)}
              className={INPUT}
            >
              {props.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          </label>

          {classEleves.length === 0 && <p className="font-bold">{t.noStudent}</p>}
          {classEleves.map((e) => (
            <div key={e.id} className={`${CARD} flex flex-wrap items-center justify-between gap-2 p-3`}>
              <span className="text-lg font-extrabold">
                {e.nom} {e.prenom}
              </span>
              <div className="flex gap-2">
                <button type="button" onClick={() => openEdit(e)} className={BTN_LIGHT}>
                  {t.editName}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMerging(e);
                    setMergeTarget("");
                  }}
                  className={BTN_LIGHT}
                >
                  {t.merge}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === "settings" && (
        <section className={`${CARD} flex flex-col gap-3 p-5`}>
          <h2 className="text-xl font-extrabold">{t.pin}</h2>
          <p className="font-bold">{t.pinNew}</p>
          <form onSubmit={savePin} className="flex flex-col gap-3">
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]{4,8}"
              required
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              className={INPUT}
            />
            <button type="submit" disabled={busy} className={BTN_DARK}>
              {t.pinSave}
            </button>
          </form>
          {pinSaved && <p className="font-extrabold">{t.pinSaved}</p>}
          {props.hasPin && !pinSaved && <p className="text-sm font-bold">{t.confirmed}</p>}
        </section>
      )}

      {tab === "account" && (
        <section className="flex flex-col gap-4">
          <div className={`${CARD} flex flex-col gap-1 p-5`}>
            <p className="text-sm font-bold text-neutral-600">{t.email}</p>
            <p className="text-xl font-black break-all">{props.email}</p>
          </div>
          <form onSubmit={savePassword} className={`${CARD} flex flex-col gap-3 p-5`}>
            <h2 className="text-xl font-extrabold">{t.savePassword}</h2>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t.newPassword}
              className={INPUT}
            />
            <button type="submit" disabled={busy} className={BTN_DARK}>
              {t.savePassword}
            </button>
            {passwordSaved && <p className="font-extrabold">{t.passwordSaved}</p>}
          </form>
        </section>
      )}

      {renaming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={saveRename}
            className="flex max-h-[90dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-black bg-white p-5 shadow-[5px_5px_0_#000]"
          >
            <h2 className="text-2xl font-extrabold">{t.renameClass}</h2>
            <input required value={renameValue} onChange={(e) => setRenameValue(e.target.value)} className={INPUT} />
            <button type="submit" disabled={busy} className={BTN_DARK}>
              {t.save}
            </button>
            <button type="button" onClick={() => setRenaming(null)} className="min-h-12 font-bold underline">
              {t.cancel}
            </button>
          </form>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={saveEdit}
            className="flex max-h-[90dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-black bg-white p-5 shadow-[5px_5px_0_#000]"
          >
            <h2 className="text-2xl font-extrabold">{t.editName}</h2>
            <input
              required
              value={editNom}
              onChange={(e) => setEditNom(e.target.value)}
              placeholder={t.lastName}
              className={INPUT}
            />
            <input
              required
              value={editPrenom}
              onChange={(e) => setEditPrenom(e.target.value)}
              placeholder={t.firstName}
              className={INPUT}
            />
            <button type="submit" disabled={busy} className={BTN_DARK}>
              {t.save}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-12 font-bold underline">
              {t.cancel}
            </button>
          </form>
        </div>
      )}

      {merging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={confirmMerge}
            className="flex max-h-[90dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-black bg-white p-5 shadow-[5px_5px_0_#000]"
          >
            <h2 className="text-2xl font-extrabold">{t.mergeTitle}</h2>
            <p className="font-bold">
              {merging.nom} {merging.prenom} → ?
            </p>
            <p className="text-sm font-bold">{t.mergeConfirm}</p>
            <select required value={mergeTarget} onChange={(e) => setMergeTarget(e.target.value)} className={INPUT}>
              <option value="">{t.target}</option>
              {classEleves
                .filter((e) => e.id !== merging.id)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nom} {e.prenom}
                  </option>
                ))}
            </select>
            <button type="submit" disabled={busy || !mergeTarget} className={BTN_DARK}>
              {t.merge}
            </button>
            <button type="button" onClick={() => setMerging(null)} className="min-h-12 font-bold underline">
              {t.cancel}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
