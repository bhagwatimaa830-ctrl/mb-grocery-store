import { useEffect, useRef, useState } from "react";
import { ImagePlus, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { productImages, type Category } from "@/data/catalogData";
import { useStore } from "./store";
import { uploadPhoto } from "./admin-extras";
import { ResolvedImage } from "./resolved-image";
import {
  emptyIconEntry,
  saveCategoryIcons,
  useCategoryIcons,
  type CategoryIconEntry,
} from "./category-icons";

/** One photo: preview + paste URL + upload + clear. Empty = the built-in default picture. */
function PhotoSlot({
  label,
  hint,
  value,
  fallback,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  fallback: string;
  onChange: (next: string) => void;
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
    <div className="flex items-center gap-3 rounded-xl border p-2">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white">
        <ResolvedImage
          src={value}
          fallback={fallback}
          alt={`${label} preview`}
          className="h-full w-full object-contain p-1"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="text-sm font-semibold">
          {label} {hint && <span className="font-normal text-muted-foreground">· {hint}</span>}
        </div>
        <Input
          aria-label={`${label} photo URL`}
          placeholder="Paste image URL, or upload"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <ImagePlus size={14} /> {busy ? "Uploading…" : "Upload"}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!value}
            onClick={() => onChange("")}
          >
            <X size={14} /> Use default
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void upload(e.target.files?.[0])}
          />
        </div>
      </div>
    </div>
  );
}

function CategoryIconRow({
  category,
  saved,
}: {
  category: Category;
  saved: CategoryIconEntry | undefined;
}) {
  const savedKey = JSON.stringify(saved ?? null);
  const [draft, setDraft] = useState<CategoryIconEntry>(() => saved ?? emptyIconEntry());
  useEffect(() => {
    setDraft(saved ?? emptyIconEntry());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey]);

  const defaultCard = productImages[category.image_index] ?? "";
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved ?? emptyIconEntry());
  const setSub = (name: string, src: string) =>
    setDraft((d) => ({ ...d, subs: { ...d.subs, [name]: src } }));

  const save = () => {
    if (saveCategoryIcons(category.id, draft)) toast.success(`${category.name} photos saved`);
    else toast.error("Could not save. Please allow browser storage and try again.");
  };

  return (
    <details className="rounded-2xl border bg-card">
      <summary className="flex cursor-pointer items-center gap-3 p-3">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border bg-white">
          <ResolvedImage
            src={saved?.image ?? ""}
            fallback={defaultCard}
            alt=""
            className="h-full w-full object-contain p-1"
          />
        </div>
        <div className="min-w-0 flex-1">
          <strong className="block truncate">{category.name}</strong>
          <small className="text-muted-foreground">
            {category.section} · {category.subcategories.length} subcategories
          </small>
        </div>
        <span className="text-xs font-semibold text-primary">Edit photos</span>
      </summary>
      <div className="space-y-3 border-t p-3">
        <PhotoSlot
          label="Category card photo"
          hint="home page & Shop by category"
          value={draft.image}
          fallback={defaultCard}
          onChange={(src) => setDraft((d) => ({ ...d, image: src }))}
        />
        {draft.image && (
          <label className="flex items-start gap-2 rounded-xl border p-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={draft.fill}
              onChange={(e) => setDraft((d) => ({ ...d, fill: e.target.checked }))}
            />
            <span>
              <strong>Photo already has its own background</strong>
              <br />
              <span className="text-muted-foreground">
                Tick for a ready-made tile image (for example one copied from another app): it fills
                the whole card, so no second colour shows behind it. Untick for a plain
                white-background product photo: it blends into the card colour.
              </span>
            </span>
          </label>
        )}
        <div>
          <h3 className="mb-2 text-sm font-bold">Sidebar icons (category page)</h3>
          <div className="grid gap-2 md:grid-cols-2">
            {["All", ...category.subcategories].map((name) => (
              <PhotoSlot
                key={name}
                label={name}
                value={draft.subs[name] ?? ""}
                fallback={draft.image || defaultCard}
                onChange={(src) => setSub(name, src)}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" onClick={save} disabled={!dirty}>
            <Save /> Save photos
          </Button>
          {dirty && <span className="text-xs text-muted-foreground">Unsaved changes</span>}
        </div>
      </div>
    </details>
  );
}

/** Admin: change the category card photo and the category-page sidebar icons for every category. */
export function CategoryIconManager() {
  const { categories } = useStore();
  const icons = useCategoryIcons();
  return (
    <section className="mt-10 space-y-3">
      <header>
        <h2 className="text-xl font-bold">Category card photos</h2>
        <p className="text-sm text-muted-foreground">
          Change the photo on each category card (home page) and the small icons in the sidebar of
          each category page. Photos are saved in this browser.
        </p>
      </header>
      {categories.map((c) => (
        <CategoryIconRow key={c.id} category={c} saved={icons[c.id]} />
      ))}
    </section>
  );
}