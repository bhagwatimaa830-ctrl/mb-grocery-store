import { useState, useSyncExternalStore } from "react";
import { Store, Clock, Truck, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/* -------------------------------------------------------------------------- */
/* Types & defaults                                                            */
/* -------------------------------------------------------------------------- */

export type StoreSettings = {
  /** How many Bestseller boxes to show on the home page. */
  bestsellerCount: number;
  /** Card scale in percent (100 = compact phone size). */
  bestsellerScale: number;
  etaText: string;
  freeDeliveryThreshold: number;
  deliveryFee: number;
  storeOpen: boolean;
};

export const STORE_SETTINGS_KEY = "mb_store_settings";

export const BESTSELLER_COUNT_MIN = 1;
export const BESTSELLER_COUNT_MAX = 12;
export const BESTSELLER_COUNT_QUICK = [4, 6, 8, 10] as const;

export const BESTSELLER_SCALE_MIN = 70;
export const BESTSELLER_SCALE_MAX = 140;
export const BESTSELLER_SCALE_STEP = 5;
export const BESTSELLER_SCALE_PRESETS = [
  { label: "Small", scale: 80 },
  { label: "Compact (Phone)", scale: 100 },
  { label: "Medium", scale: 120 },
  { label: "Large", scale: 140 },
] as const;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  bestsellerCount: 6,
  bestsellerScale: 100,
  etaText: "Delivery in 21 minutes",
  freeDeliveryThreshold: 199,
  deliveryFee: 25,
  storeOpen: true,
};

/** Pixel metrics for the Bestseller cards at a given scale (percent). */
export function getBestsellerMetrics(scale: number) {
  const f = scale / 100;
  const px = (n: number, min = 0) => Math.max(min, Math.round(n * f));
  return {
    minCard: px(90, 60),
    maxCard: px(150, 100),
    rowGap: px(10, 6),
    colGap: px(8, 4),
    pad: px(5, 2),
    padBottom: px(11, 6),
    cardRadius: px(12, 6),
    innerGap: px(4, 2),
    cellRadius: px(8, 4),
    pillFont: px(9, 7),
    pillPadY: px(2, 1),
    pillPadX: px(6, 4),
    titleFont: px(11, 9),
    titleMarginTop: px(4, 2),
  };
}
export type BestsellerMetrics = ReturnType<typeof getBestsellerMetrics>;

/* -------------------------------------------------------------------------- */
/* Parsing / validation                                                        */
/* -------------------------------------------------------------------------- */

function toNumber(v: unknown): number {
  return typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
}

function toAmount(v: unknown, fallback: number): number {
  const n = toNumber(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function toCount(v: unknown, fallback: number): number {
  const n = toNumber(v);
  return Number.isFinite(n)
    ? clamp(Math.round(n), BESTSELLER_COUNT_MIN, BESTSELLER_COUNT_MAX)
    : fallback;
}

/** Valid scale, rounded to the slider step. Older saves used compact/medium/large. */
function toScale(v: unknown, legacySize: unknown, fallback: number): number {
  let n = toNumber(v);
  if (!Number.isFinite(n)) {
    n = legacySize === "medium" ? 120 : legacySize === "large" ? 140 : NaN;
  }
  if (!Number.isFinite(n)) return fallback;
  const stepped = Math.round(n / BESTSELLER_SCALE_STEP) * BESTSELLER_SCALE_STEP;
  return clamp(stepped, BESTSELLER_SCALE_MIN, BESTSELLER_SCALE_MAX);
}

/** Turns anything (including corrupt JSON values) into a valid StoreSettings. */
export function sanitizeStoreSettings(raw: unknown): StoreSettings {
  const d = DEFAULT_STORE_SETTINGS;
  if (typeof raw !== "object" || raw === null) return d;
  const o = raw as Record<string, unknown>;
  const eta = typeof o["etaText"] === "string" ? o["etaText"].trim() : "";
  return {
    bestsellerCount: toCount(o["bestsellerCount"], d.bestsellerCount),
    bestsellerScale: toScale(o["bestsellerScale"], o["bestsellerSize"], d.bestsellerScale),
    etaText: eta || d.etaText,
    freeDeliveryThreshold: toAmount(o["freeDeliveryThreshold"], d.freeDeliveryThreshold),
    deliveryFee: toAmount(o["deliveryFee"], d.deliveryFee),
    storeOpen: typeof o["storeOpen"] === "boolean" ? o["storeOpen"] : d.storeOpen,
  };
}

/* -------------------------------------------------------------------------- */
/* localStorage-backed external store (SSR / hydration safe)                   */
/* -------------------------------------------------------------------------- */

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedValue: StoreSettings = DEFAULT_STORE_SETTINGS;

function readSnapshot(): StoreSettings {
  if (typeof window === "undefined") return DEFAULT_STORE_SETTINGS;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORE_SETTINGS_KEY);
  } catch {
    raw = null;
  }
  if (raw === cachedRaw) return cachedValue; // stable reference between reads
  cachedRaw = raw;
  try {
    cachedValue = raw ? sanitizeStoreSettings(JSON.parse(raw)) : DEFAULT_STORE_SETTINGS;
  } catch {
    cachedValue = DEFAULT_STORE_SETTINGS;
  }
  return cachedValue;
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORE_SETTINGS_KEY || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Non-hook read, e.g. for checkout logic. */
export function readStoreSettings(): StoreSettings {
  return readSnapshot();
}

/** Saves settings; returns false if the browser blocked storage. */
export function saveStoreSettings(next: StoreSettings): boolean {
  try {
    window.localStorage.setItem(STORE_SETTINGS_KEY, JSON.stringify(sanitizeStoreSettings(next)));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

/** React hook: defaults on the server and first hydration pass, then real values. */
export function useStoreSettings(): StoreSettings {
  return useSyncExternalStore(subscribe, readSnapshot, () => DEFAULT_STORE_SETTINGS);
}

/* -------------------------------------------------------------------------- */
/* Admin panel                                                                 */
/* -------------------------------------------------------------------------- */

type Draft = {
  count: string;
  scale: string;
  etaText: string;
  threshold: string;
  fee: string;
  open: boolean;
};

const toDraft = (s: StoreSettings): Draft => ({
  count: String(s.bestsellerCount),
  scale: String(s.bestsellerScale),
  etaText: s.etaText,
  threshold: String(s.freeDeliveryThreshold),
  fee: String(s.deliveryFee),
  open: s.storeOpen,
});

export function StoreSettingsPanel() {
  const current = useStoreSettings();
  const [draft, setDraft] = useState<Draft>(() => toDraft(current));
  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(current));
  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  const save = () => {
    const next = sanitizeStoreSettings({
      bestsellerCount: draft.count,
      bestsellerScale: draft.scale,
      etaText: draft.etaText,
      freeDeliveryThreshold: draft.threshold,
      deliveryFee: draft.fee,
      storeOpen: draft.open,
    });
    if (saveStoreSettings(next)) {
      setDraft(toDraft(next));
      toast.success("Store settings saved");
    } else {
      toast.error("Couldn't save settings. Please allow browser storage and try again.");
    }
  };

  const reset = () => setDraft(toDraft(DEFAULT_STORE_SETTINGS));

  return (
    <section className="space-y-6 rounded-2xl border bg-card p-4 sm:p-6">
      <header>
        <h2 className="text-lg font-semibold">Store &amp; Home Layout Settings</h2>
        <p className="text-sm text-muted-foreground">
          Changes apply to the storefront after you press Save Settings.
        </p>
      </header>

      {/* Store open / closed */}
      <div className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Store size={16} /> Store status
        </h3>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Store status">
          <Button
            type="button"
            role="radio"
            aria-checked={draft.open}
            variant={draft.open ? "default" : "outline"}
            onClick={() => patch({ open: true })}
          >
            Store Open
          </Button>
          <Button
            type="button"
            role="radio"
            aria-checked={!draft.open}
            variant={!draft.open ? "default" : "outline"}
            onClick={() => patch({ open: false })}
          >
            Temporarily Closed
          </Button>
        </div>
        {!draft.open && (
          <p className="text-xs text-muted-foreground">
            Customers will see a “temporarily closed” banner on the home page.
          </p>
        )}
      </div>

      {/* Delivery & order rules */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Truck size={16} /> Delivery &amp; order rules
        </h3>
        <label className="block space-y-1 text-sm">
          <span className="flex items-center gap-1 text-muted-foreground">
            <Clock size={13} /> Delivery ETA badge text
          </span>
          <Input
            value={draft.etaText}
            maxLength={60}
            onChange={(e) => patch({ etaText: e.target.value })}
            placeholder={DEFAULT_STORE_SETTINGS.etaText}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="text-muted-foreground">Free delivery above (₹)</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              value={draft.threshold}
              onChange={(e) => patch({ threshold: e.target.value })}
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="text-muted-foreground">Standard delivery fee (₹)</span>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              value={draft.fee}
              onChange={(e) => patch({ fee: e.target.value })}
            />
          </label>
        </div>
      </div>

      {/* Bestseller layout */}
      <div className="space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <LayoutGrid size={16} /> Bestseller section
        </h3>

        <div className="space-y-2">
          <label className="block text-sm text-muted-foreground" htmlFor="bestseller-count">
            Bestseller box count ({BESTSELLER_COUNT_MIN}–{BESTSELLER_COUNT_MAX})
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id="bestseller-count"
              className="w-24"
              type="number"
              inputMode="numeric"
              min={BESTSELLER_COUNT_MIN}
              max={BESTSELLER_COUNT_MAX}
              value={draft.count}
              onChange={(e) => patch({ count: e.target.value })}
            />
            {BESTSELLER_COUNT_QUICK.map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={draft.count === String(n) ? "default" : "outline"}
                onClick={() => patch({ count: String(n) })}
              >
                {n}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Shows your favourite categories first, then other visible categories to fill the count.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-sm text-muted-foreground" htmlFor="bestseller-scale">
            Bestseller card size ({BESTSELLER_SCALE_MIN}–{BESTSELLER_SCALE_MAX}%)
          </label>
          <div className="flex items-center gap-3">
            <input
              id="bestseller-scale"
              type="range"
              className="flex-1 accent-primary"
              min={BESTSELLER_SCALE_MIN}
              max={BESTSELLER_SCALE_MAX}
              step={BESTSELLER_SCALE_STEP}
              value={clamp(
                Number(draft.scale) || DEFAULT_STORE_SETTINGS.bestsellerScale,
                BESTSELLER_SCALE_MIN,
                BESTSELLER_SCALE_MAX,
              )}
              onChange={(e) => patch({ scale: e.target.value })}
            />
            <Input
              className="w-20"
              type="number"
              inputMode="numeric"
              min={BESTSELLER_SCALE_MIN}
              max={BESTSELLER_SCALE_MAX}
              step={BESTSELLER_SCALE_STEP}
              value={draft.scale}
              onChange={(e) => patch({ scale: e.target.value })}
            />
            <span className="text-sm">%</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {BESTSELLER_SCALE_PRESETS.map((p) => (
              <Button
                key={p.scale}
                type="button"
                size="sm"
                variant={draft.scale === String(p.scale) ? "default" : "outline"}
                onClick={() => patch({ scale: String(p.scale) })}
              >
                {p.label} · {p.scale}%
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={save} disabled={!dirty}>
          Save Settings
        </Button>
        <Button type="button" variant="outline" onClick={reset}>
          Reset to defaults
        </Button>
        {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
      </div>
    </section>
  );
}