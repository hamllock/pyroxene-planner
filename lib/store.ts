"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { SavedState, Settings } from "./planner";

const KEY = "pyroxene-planner";
const listeners = new Set<() => void>();
let cache: string | null | undefined;

function read(): string | null {
  if (cache === undefined) cache = window.localStorage.getItem(KEY);
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = event.newValue;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveState(state: SavedState) {
  cache = JSON.stringify(state);
  window.localStorage.setItem(KEY, cache);
  listeners.forEach((l) => l());
}

export function clearState() {
  cache = null;
  window.localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

function parse(stored: string | null): Partial<SavedState> {
  if (!stored) return {};
  try {
    return JSON.parse(stored) as Partial<SavedState>;
  } catch {
    return {};
  }
}

export function useSavedState(defaults: Settings): SavedState | null {
  const stored = useSyncExternalStore(subscribe, read, () => undefined);
  return useMemo(() => {
    if (stored === undefined) return null;
    const parsed = parse(stored);
    return {
      settings: { ...defaults, ...parsed.settings },
      plans: parsed.plans ?? {},
    };
  }, [stored, defaults]);
}

function noop() {
  return () => {};
}

function todayIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10);
}

export function useToday(): string | null {
  return useSyncExternalStore(noop, todayIso, () => null);
}
