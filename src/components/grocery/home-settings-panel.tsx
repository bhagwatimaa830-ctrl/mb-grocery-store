import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ImagePlus, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_HOME_SETTINGS,
  MAX_DEAL_CARDS,
  THEMES,
  THEME_LABELS,
  THEME_SWATCH,
  sanitizeHomeSettings,
  type DealCard,
  type HomeSettings,
  type ThemeName,
} from "@/lib/home-settings";
import { useStore } from "./store";
import { uploadPhoto } from "./admin-extras";
import { ResolvedImage } from "./resolved-image";
import { toStorageRef } from "./product-gallery";

// `home_settings` is not in the generated Supabase types, so an untyped client is used.
const db = supabase as unknown as SupabaseClient;

/** Colour choice: Yellow / Red / Blue / Green / White. */
function ThemePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ThemeName;
  onChange: (next: ThemeName) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {THEMES.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={value === t}
            onClick={() => onChange(t)}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
              value === t ? "border-primary ring-2 ring-primary/40" : "hover:bg-muted"
            }`}
          >
            <span
              className="h-4 w-4 rounded-full border border-black/15"
              style={{ background: THEME_SWATCH[t] }}
            />
            {THEME_LABELS[t]}
          </button>
        ))}
      </div>
    </div>
  );
}

/** One photo: preview + paste URL + upload + clear. */
function PhotoField({
  label,
  value,
  onChange,
  fallback = "",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  fallback?: string;
}) {
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const saved = await uploadPhoto(file);
      if (saved) onChange(saved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Photo upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border bg-white">
        <ResolvedImage
          src={value}
          fallback={fallback}
          alt=""
          className="h-full w-full object-contain p-1"
        />
      </div>
      <Input
        className="min-w-[180px] flex-1"
        aria-label={`${label} URL`}
        placeholder={`${label}: paste URL or upload`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
      >
        <ImagePlus size={14} /> {busy ? "…" : "Upload"}
      </Button>
      <Button type="button" size="sm" variant="ghost" disabled={!value} onClick={() => onChange("")}>
        <X size={14} />
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => void upload(e.target.files?.[0])}
      />
    </div>
  );
}

/** Admin: home page hero banner, deal strip and the yellow deal box. Saved in Supabase. */
export function HomeSettingsPanel() {
  const { categories } = useStore();
  const qc = useQueryClient();

  // Read the saved values straight from the table (not the signed copy customers get).
  const { data, error, isLoading } = useQuery({
    queryKey: ["home-settings-raw"],
    retry: false,
    queryFn: async (): Promise<HomeSettings> => {
      const { data: row, error: readError } = await db
        .from("home_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();
      if (readError) throw readError;
      return sanitizeHomeSettings({ banner: row?.banner, deals: row?.deals });
    },
  });

  const savedKey = JSON.stringify(data ?? null);
  const [draft, setDraft] = useState<HomeSettings>(DEFAULT_HOME_SETTINGS);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) setDraft(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey]);

  const dirty = data ? JSON.stringify(draft) !== savedKey : false;
  const banner = draft.banner;
  const deals = draft.deals;
  const patchBanner = (p: Partial<HomeSettings["banner"]>) =>
    setDraft((d) => ({ ...d, banner: { ...d.banner, ...p } }));
  const patchDeals = (p: Partial<HomeSettings["deals"]>) =>
    setDraft((d) => ({ ...d, deals: { ...d.deals, ...p } }));
  const patchCard = (i: number, p: Partial<DealCard>) =>
    patchDeals({ cards: deals.cards.map((c, j) => (j === i ? { ...c, ...p } : c)) });

  const save = async () => {
    setSaving(true);
    // Photos are saved as `storage:<path>` (never as expiring signed links).
    const clean = sanitizeHomeSettings({
      banner: { ...draft.banner, image: toStorageRef(draft.banner.image) },
      deals: {
        ...draft.deals,
        cards: draft.deals.cards.map((c) => ({ ...c, image: toStorageRef(c.image) })),
      },
    });
    const { error: saveError } = await db.from("home_settings").upsert({
      id: 1,
      banner: clean.banner,
      deals: clean.deals,
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    if (saveError) {
      toast.error(
        /row-level security|permission/i.test(saveError.message)
          ? "Only store admins can save. Check the admin policy in home-settings.sql."
          : saveError.message,
      );
      return;
    }
    toast.success("Home settings saved for all customers");
    await qc.invalidateQueries({ queryKey: ["home-settings-raw"] });
    void qc.refetchQueries({ queryKey: ["catalog"] });
  };

  if (isLoading) return <p className="mb-6 text-sm">Loading home settings…</p>;
  if (error)
    return (
      <p className="notice mb-6">
        Home settings are not set up yet ({error instanceof Error ? error.message : "error"}). Run{" "}
        <code>home-settings.sql</code> in the Supabase SQL editor, then reload this page.
      </p>
    );

  return (
    <section className="mb-10 space-y-8 rounded-2xl border bg-card p-4 sm:p-6">
      <header>
        <h2 className="text-xl font-bold">Home page settings</h2>
        <p className="text-sm text-muted-foreground">
          Saved in Supabase: every customer sees these changes.
        </p>
      </header>

      {/* ---- Hero banner + strip ---- */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">1. Hero banner &amp; deal strip</h3>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={banner.enabled}
              onChange={(e) => patchBanner({ enabled: e.target.checked })}
            />
            Show the hero banner
          </label>
        </div>
        {!banner.enabled && (
          <p className="text-xs text-muted-foreground">
            The banner and the strip under it are hidden on the home page.
          </p>
        )}
        <ThemePicker
          label="Banner colour (used for the whole top section when the box below is off)"
          value={banner.theme}
          onChange={(theme) => patchBanner({ theme })}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            <span className="text-muted-foreground">Heading</span>
            <Input value={banner.heading} onChange={(e) => patchBanner({ heading: e.target.value })} />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="text-muted-foreground">Subtitle</span>
            <Textarea
              rows={2}
              value={banner.subtitle}
              onChange={(e) => patchBanner({ subtitle: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted-foreground">Button text</span>
            <Input
              value={banner.buttonText}
              onChange={(e) => patchBanner({ buttonText: e.target.value })}
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted-foreground">Button opens (category)</span>
            <select
              className="w-full rounded-md border p-2"
              value={banner.categoryId}
              onChange={(e) => patchBanner({ categoryId: e.target.value })}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="space-y-1">
          <span className="text-sm text-muted-foreground">Banner image (right side)</span>
          <PhotoField
            label="Banner image"
            value={banner.image}
            onChange={(image) => patchBanner({ image })}
          />
          <p className="text-xs text-muted-foreground">
            Empty = a product photo is used. A transparent PNG looks best on the dark banner.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={banner.showDeal}
            onChange={(e) => patchBanner({ showDeal: e.target.checked })}
          />
          Show the “Today’s deal” strip
        </label>
        {banner.showDeal && (
          <Input
            aria-label="Today's deal text"
            placeholder="TODAY'S DEAL: Get FREE delivery on orders above ₹199 (empty = automatic)"
            value={banner.dealText}
            onChange={(e) => patchBanner({ dealText: e.target.value })}
          />
        )}
      </div>

      {/* ---- Yellow box ---- */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">2. Yellow box &amp; deal cards</h3>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={deals.enabled}
              onChange={(e) => patchDeals({ enabled: e.target.checked })}
            />
            Show the yellow box on the home page
          </label>
        </div>
        <ThemePicker
          label="Box colour (also colours the header and tabs above it)"
          value={deals.theme}
          onChange={(theme) => patchDeals({ theme })}
        />
        <div className={`space-y-3 ${deals.enabled ? "" : "opacity-50"}`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="text-muted-foreground">Top pill (e.g. WELCOME)</span>
              <Input value={deals.label} onChange={(e) => patchDeals({ label: e.target.value })} />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">Tall card caption (e.g. BACHAT DEALS)</span>
              <Input
                value={deals.featuredLabel}
                onChange={(e) => patchDeals({ featuredLabel: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">Heading</span>
              <Input value={deals.heading} onChange={(e) => patchDeals({ heading: e.target.value })} />
            </label>
            <label className="block text-sm">
              <span className="text-muted-foreground">Offer badge (pill)</span>
              <Input value={deals.badge} onChange={(e) => patchDeals({ badge: e.target.value })} />
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="text-muted-foreground">Subtitle</span>
              <Input
                value={deals.subtitle}
                onChange={(e) => patchDeals({ subtitle: e.target.value })}
              />
            </label>
          </div>

          <p className="text-xs text-muted-foreground">
            Deal cards (up to {MAX_DEAL_CARDS}). Card 1 is the tall featured card, the others are
            the small cards. No cards = the first categories are shown automatically.
          </p>
          {deals.cards.map((card, i) => (
            <div key={i} className="space-y-2 rounded-xl border p-3">
              <div className="flex items-center justify-between">
                <strong className="text-sm">
                  Card {i + 1}
                  {i === 0 ? " · tall featured card" : ""}
                </strong>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove card ${i + 1}`}
                  onClick={() => patchDeals({ cards: deals.cards.filter((_, j) => j !== i) })}
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                <label className="text-xs text-muted-foreground sm:col-span-2">
                  Title
                  <Input
                    value={card.title}
                    placeholder="e.g. Kitchen Essentials"
                    onChange={(e) => patchCard(i, { title: e.target.value })}
                  />
                </label>
                <label className="text-xs text-muted-foreground">
                  Old price ₹
                  <Input
                    inputMode="decimal"
                    value={card.oldPrice}
                    placeholder="60"
                    onChange={(e) => patchCard(i, { oldPrice: e.target.value })}
                  />
                </label>
                <label className="text-xs text-muted-foreground">
                  New price ₹
                  <Input
                    inputMode="decimal"
                    value={card.newPrice}
                    placeholder="48"
                    onChange={(e) => patchCard(i, { newPrice: e.target.value })}
                  />
                </label>
                <label className="text-xs text-muted-foreground sm:col-span-2">
                  Discount tag
                  <Input
                    value={card.tag}
                    placeholder="Up to 75% OFF"
                    onChange={(e) => patchCard(i, { tag: e.target.value })}
                  />
                </label>
                <label className="text-xs text-muted-foreground sm:col-span-2">
                  Opens category
                  <select
                    className="w-full rounded-md border p-2 text-sm"
                    value={card.categoryId}
                    onChange={(e) => patchCard(i, { categoryId: e.target.value })}
                  >
                    <option value="">All categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <PhotoField
                label="Card image"
                value={card.image}
                onChange={(image) => patchCard(i, { image })}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            disabled={deals.cards.length >= MAX_DEAL_CARDS}
            onClick={() =>
              patchDeals({
                cards: [
                  ...deals.cards,
                  { title: "", oldPrice: "", newPrice: "", tag: "", image: "", categoryId: "" },
                ],
              })
            }
          >
            <Plus /> Add deal card ({deals.cards.length}/{MAX_DEAL_CARDS})
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => void save()} disabled={!dirty || saving}>
          <Save /> {saving ? "Saving…" : "Save home settings"}
        </Button>
        <Button type="button" variant="outline" onClick={() => setDraft(DEFAULT_HOME_SETTINGS)}>
          <RotateCcw /> Fill with defaults
        </Button>
        {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
      </div>
    </section>
  );
}