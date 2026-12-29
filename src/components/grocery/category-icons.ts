import { useSyncExternalStore } from "react";
import { productImages, type Category, type Product } from "@/data/catalogData";
import { productImageUrl } from "@/lib/product-image";
import { resolveImageUrl } from "./product-gallery";

/**
 * Custom category photos, saved in this browser's localStorage (no database changes):
 * - `image`: the photo on the category card (home page, "Shop by category" pages)
 * - `subs`:  the small icons in the category page sidebar ("All" + each subcategory)
 */
export const ICONS_KEY = "mb_category_icons_v1";
export const ICONS_EVENT = "mb-category-icons-changed";

/** `fill`: the card photo already has its own background, so it fills the whole card
 *  (true), or it is a plain white-background photo that blends into the card colour (false). */
export type CategoryIconEntry = { image: string; fill: boolean; subs: Record<string, string> };
export type CategoryIconMap = Record<string, CategoryIconEntry>;

const EMPTY_MAP: CategoryIconMap = {};
export const emptyIconEntry = (): CategoryIconEntry => ({ image: "", fill: true, subs: {} });

const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function sanitizeEntry(raw: unknown): CategoryIconEntry {
  if (typeof raw !== "object" || raw === null) return emptyIconEntry();
  const o = raw as Record<string, unknown>;
  const subs: Record<string, string> = {};
  const rawSubs = o["subs"];
  if (typeof rawSubs === "object" && rawSubs !== null && !Array.isArray(rawSubs)) {
    for (const [name, value] of Object.entries(rawSubs as Record<string, unknown>)) {
      const src = clean(value);
      if (src) subs[name] = src;
    }
  }
  return { image: clean(o["image"]), fill: o["fill"] !== false, subs };
}

const isEmptyEntry = (e: CategoryIconEntry) => !e.image && Object.keys(e.subs).length === 0;

function sanitizeMap(raw: unknown): CategoryIconMap {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return EMPTY_MAP;
  const out: CategoryIconMap = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const entry = sanitizeEntry(value);
    if (!isEmptyEntry(entry)) out[id] = entry;
  }
  return out;
}

let cachedRaw: string | null | undefined;
let cachedMap: CategoryIconMap = EMPTY_MAP;

function readSnapshot(): CategoryIconMap {
  if (typeof window === "undefined") return EMPTY_MAP;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(ICONS_KEY);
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
    if (e.key === ICONS_KEY || e.key === null) onChange();
  };
  window.addEventListener(ICONS_EVENT, onChange); // same tab
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    window.removeEventListener(ICONS_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Saves (or removes, when empty) one category's photos. Returns false if storage is blocked. */
export function saveCategoryIcons(categoryId: string, entry: CategoryIconEntry): boolean {
  const next: CategoryIconMap = { ...readSnapshot() };
  const cleaned = sanitizeEntry(entry);
  if (isEmptyEntry(cleaned)) delete next[categoryId];
  else next[categoryId] = cleaned;
  try {
    window.localStorage.setItem(ICONS_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(ICONS_EVENT));
  return true;
}

/** React hook: categoryId -> custom photos. Empty on the server and first hydration pass. */
export function useCategoryIcons(): CategoryIconMap {
  return useSyncExternalStore(subscribe, readSnapshot, () => EMPTY_MAP);
}

/**
 * The picture for a category card, as a ready-to-use URL:
 * 1. the admin's custom card photo, if set
 * 2. otherwise the first active product's picture in that category
 * 3. otherwise the category's built-in picture, then `fallback`
 */
export function resolveCategoryIconPicture(
  category: Category,
  icons: CategoryIconMap,
  products: readonly Product[],
  fallback: string,
): string {
  const custom = resolveImageUrl(icons[category.id]?.image);
  if (custom) return custom;
  const own = products.find((p) => p.active && p.category_id === category.id);
  if (own) {
    const url = productImageUrl(own);
    if (url) return url;
  }
  return productImages[category.image_index] ?? fallback;
}