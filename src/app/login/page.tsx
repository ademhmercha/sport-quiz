"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useLang } from "@/components/LangProvider";

export default function LoginPage() {
  const { t, lang, setLang } = useLang();
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    const supabase = createClient();
    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setLoading(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }
    if (mode === "signup" && !result.data.session) {
      setMessage(
        lang === "ar"
          ? "تفقد بريدك لتأكيد الحساب، ثم دخول."
          : "Vérifie ta boîte mail pour confirmer le compte, puis connecte-toi."
      );
      setMode("login");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 bg-[#F5F5F2] p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-black leading-tight sm:text-3xl">{t.appName}</h1>
          <p className="mt-1 text-base font-semibold text-neutral-700">{t.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
          className="min-h-12 shrink-0 rounded-xl border-2 border-black bg-white px-3 text-sm font-extrabold active:bg-black active:text-white"
        >
          {t.langSwitch}
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-2xl border-2 border-black bg-white p-5 shadow-[4px_4px_0_#000]"
      >
        <h2 className="text-2xl font-extrabold">
          {mode === "login" ? t.login : t.signup}
        </h2>

        <label className="flex flex-col gap-1 font-bold">
          {t.email}
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-14 rounded-xl border-2 border-black bg-white px-4 text-lg"
          />
        </label>

        <label className="flex flex-col gap-1 font-bold">
          {t.password}
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-14 rounded-xl border-2 border-black bg-white px-4 text-lg"
          />
        </label>

        {error && (
          <p className="rounded-xl border-2 border-red-700 bg-red-50 p-3 font-bold text-red-900">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-xl border-2 border-black bg-white p-3 font-bold">{message}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="min-h-16 rounded-xl border-2 border-black bg-black text-xl font-extrabold text-white active:bg-neutral-800 disabled:opacity-50"
        >
          {loading ? "…" : mode === "login" ? t.submitLogin : t.submitSignup}
        </button>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
          className="min-h-12 font-bold underline"
        >
          {mode === "login" ? t.noAccount : t.hasAccount}
        </button>
      </form>
    </main>
  );
}
