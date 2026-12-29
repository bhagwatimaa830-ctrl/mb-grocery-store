import { useSyncExternalStore } from "react";

/**
 * Custom Bestseller 2x2 collage photos, per category.
 * Stored in this browser's localStorage (no DB changes) and synced across
 * components/tabs through a custom window event.
 */
export const COLLAGE_KEY = "mb_collage_photos_v2";
export const COLLAGE_EVENT = "mb-collage-photos-changed";
export const COLLAGE_SLOTS = 4;

export type CollageMap = Record<string, string[]>;

const EMPTY_MAP: CollageMap = {};

/** Exactly 4 trimmed strings ("" for empty slots). */
export function normalizeCollage(photos: readonly (string | null | undefined)[]): string[] {
  return Array.from({ length: COLLAGE_SLOTS }, (_, i) => (photos[i] ?? "").trim());
}

export const emptyCollage = (): string[] => normalizeCollage([]);

function sanitizeMap(raw: unknown): CollageMap {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return EMPTY_MAP;
  const out: CollageMap = {};
  for (const [categoryId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(value)) continue;
    const photos = normalizeCollage(value.map((v) => (typeof v === "string" ? v : "")));
    if (photos.some(Boolean)) out[categoryId] = photos;
  }
  return out;
}

let cachedRaw: string | null | undefined;
let cachedMap: CollageMap = EMPTY_MAP;

function readSnapshot(): CollageMap {
  if (typeof window === "undefined") return EMPTY_MAP;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(COLLAGE_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedMap; // stable reference between reads
  cachedRaw = raw;
  try {
    cachedMap = raw ? sanitizeMap(JSON.parse(raw)) : EMPTY_MAP;
  } catch {
    cachedMap = EMPTY_MAP;
  }
  return cachedMap;
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === COLLAGE_KEY || e.key === null) onChange();
  };
  window.addEventListener(COLLAGE_EVENT, onChange); // same tab
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    window.removeEventListener(COLLAGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The saved 4 photos for one category (always 4 entries, "" when empty). */
export function getCategoryCollage(categoryId: string): string[] {
  return normalizeCollage(readSnapshot()[categoryId] ?? []);
}

/** Saves (or clears, if all 4 are empty) a category's collage. Returns false if storage is blocked. */
export function saveCategoryCollage(categoryId: string, photos: readonly string[]): boolean {
  const next: CollageMap = { ...readSnapshot() };
  const cleaned = normalizeCollage(photos);
  if (cleaned.some(Boolean)) next[categoryId] = cleaned;
  else delete next[categoryId];
  try {
    window.localStorage.setItem(COLLAGE_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(COLLAGE_EVENT));
  return true;
}

/** React hook: map of categoryId -> 4 photos. Empty on the server and first hydration pass. */
export function useCategoryCollages(): CollageMap {
  return useSyncExternalStore(subscribe, readSnapshot, () => EMPTY_MAP);
}