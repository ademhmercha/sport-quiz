"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLang } from "@/components/LangProvider";

type NavKey = "start" | "classes" | "history" | "students" | "settings" | "account";

type Props = {
  email: string;
  children: ReactNode;
};

function Icon({ name }: { name: NavKey | "menu" | "close" | "logout" }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (name) {
    case "start":
      return (
        <svg {...common}>
          <path d="M5 3l14 9-14 9V3z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "classes":
      return (
        <svg {...common}>
          <path d="M3 7l9-4 9 4-9 4-9-4z" />
          <path d="M3 12l9 4 9-4" />
          <path d="M3 17l9 4 9-4" />
        </svg>
      );
    case "history":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "students":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <path d="M16 5.5a3 3 0 0 1 0 5.5" />
          <path d="M17 14c2.2.7 4 2.6 4 5" />
        </svg>
      );
    case "settings":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      );
    case "account":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>
      );
    case "menu":
      return (
        <svg {...common}>
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      );
    case "logout":
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5M21 12H9" />
        </svg>
      );
  }
}

export default function AppShell({ email, children }: Props) {
  const { t, lang, setLang } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  const tabParam = searchParams.get("tab");
  const active: NavKey =
    pathname === "/dashboard"
      ? "start"
      : tabParam === "classes" ||
        tabParam === "history" ||
        tabParam === "students" ||
        tabParam === "settings" ||
        tabParam === "account"
      ? tabParam
      : "history";

  const items: { key: NavKey; label: string; href: string }[] = [
    { key: "start", label: t.startTitle, href: "/dashboard" },
    { key: "classes", label: t.classes, href: "/gestion?tab=classes" },
    { key: "history", label: t.history, href: "/gestion?tab=history" },
    { key: "students", label: t.students, href: "/gestion?tab=students" },
    { key: "settings", label: t.settings, href: "/gestion?tab=settings" },
    { key: "account", label: t.account, href: "/gestion?tab=account" },
  ];

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  async function logout() {
    const { createClient } = await import("@/lib/supabase/client");
    await createClient().auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col gap-1 bg-white p-4">
      <div className="mb-4 flex items-center justify-between gap-2 border-b-2 border-black pb-3">
        <div>
          <p className="text-lg font-black leading-tight">{t.appName}</p>
          <p className="text-xs font-bold text-neutral-600">{t.subtitle}</p>
        </div>
        <button
          type="button"
          aria-label={t.langSwitch}
          onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
          className="hidden min-h-10 shrink-0 rounded-lg border-2 border-black px-2 text-xs font-extrabold active:bg-black active:text-white md:inline-flex md:items-center"
        >
          {t.langSwitch}
        </button>
      </div>

      <nav className="flex flex-col gap-1.5">
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => go(item.href)}
              className={`flex min-h-13 items-center gap-3 rounded-xl px-3 text-left text-base font-extrabold transition-colors ${
                isActive
                  ? "border-2 border-black bg-black text-white"
                  : "border-2 border-transparent text-black hover:border-black hover:bg-neutral-100 active:bg-neutral-200"
              }`}
            >
              <Icon name={item.key} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-2 border-t-2 border-black pt-3">
        <p className="truncate text-xs font-bold text-neutral-600" title={email}>
          {email}
        </p>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex min-h-12 items-center gap-3 rounded-xl border-2 border-red-700 px-3 text-sm font-extrabold text-red-800 active:bg-red-700 active:text-white"
        >
          <Icon name="logout" />
          <span>{t.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F5F2] text-black">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-68 border-e-2 border-black md:block">
        {sidebar}
      </aside>

      <div className="flex min-h-screen flex-col md:ms-68">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-2 border-b-2 border-black bg-white px-3 md:hidden">
          <button
            type="button"
            aria-label={t.manageLink}
            onClick={() => setOpen(true)}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border-2 border-black px-3 font-extrabold active:bg-black active:text-white"
          >
            <Icon name="menu" />
            <span className="text-sm">{t.manageLink}</span>
          </button>
          <span className="min-w-0 flex-1 truncate text-center text-base font-black">{t.appName}</span>
          <button
            type="button"
            onClick={() => setLang(lang === "fr" ? "ar" : "fr")}
            className="min-h-11 shrink-0 rounded-xl border-2 border-black px-2.5 text-xs font-extrabold"
          >
            {t.langSwitch}
          </button>
        </header>

        <main className="mx-auto w-full max-w-3xl flex-1 p-3 pb-10 sm:p-6">{children}</main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label={t.cancel}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="absolute inset-y-0 start-0 w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-e-2 border-black bg-white shadow-xl">
            <button
              type="button"
              aria-label={t.cancel}
              onClick={() => setOpen(false)}
              className="absolute end-2 top-3 z-10 flex min-h-10 w-10 items-center justify-center rounded-lg border-2 border-black bg-white"
            >
              <Icon name="close" />
            </button>
            {sidebar}
          </div>
        </div>
      )}
    </div>
  );
}
