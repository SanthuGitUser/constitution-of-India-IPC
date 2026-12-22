import { useSyncExternalStore } from "react";

/** A small value saved in localStorage and shared by every component that reads it. */
export function createStored<T>(key: string, fallback: T) {
  const listeners = new Set<() => void>();
  let value: T = fallback;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw) as T;
      value = Array.isArray(fallback) ? saved : ({ ...fallback, ...saved } as T);
    }
  } catch {
    value = fallback;
  }
  const set = (next: T | ((v: T) => T)) => {
    value = typeof next === "function" ? (next as (v: T) => T)(value) : next;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: keep it in memory */
    }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  const use = () => useSyncExternalStore(subscribe, () => value, () => value);
  return { use, set, get: () => value };
}
