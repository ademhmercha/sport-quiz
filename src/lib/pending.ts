"use client";

import { useSyncExternalStore } from "react";

export const PENDING_KEY = "chaima_pending";

export type PendingAnswer = {
  localId: string;
  seance_id: string;
  nom: string;
  prenom: string;
  reponses: Record<string, string | null | undefined>;
};

export function makeLocalId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function readPending(): PendingAnswer[] {
  try {
    const value = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function savePending(items: PendingAnswer[]) {
  localStorage.setItem(PENDING_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("pending-change"));
}

function subscribe(callback: () => void) {
  window.addEventListener("pending-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("pending-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  return localStorage.getItem(PENDING_KEY) ?? "[]";
}

function getServerSnapshot() {
  return "[]";
}

export function usePending(): PendingAnswer[] {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export async function flushPending(): Promise<number> {
  const queue = readPending();
  if (queue.length === 0) return 0;
  const remaining: PendingAnswer[] = [];
  for (const item of queue) {
    try {
      const res = await fetch("/api/reponses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });
      if (!res.ok) remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }
  savePending(remaining);
  return queue.length - remaining.length;
}
