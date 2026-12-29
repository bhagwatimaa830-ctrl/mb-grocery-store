import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { resolveImageUrl, toStorageRef } from "./product-gallery";

type GalleryImagesFieldProps = {
  /** Extra gallery images (the product's main image_url is managed separately). */
  value: string[];
  onChange: (next: string[]) => void;
  /**
   * Optional uploader returning a public URL (e.g. your Supabase storage upload).
   * If omitted, photos are resized and stored inline as data URLs.
   */
  upload?: (file: File) => Promise<string>;
  max?: number;
};

/** True for values an <img> can load once resolved (storage paths are resolved first). */
const isUsableImage = (s: string) => /^(https?:\/\/|data:image\/|blob:|\/|storage:)/i.test(s);

/** Resize to max 1024px and re-encode as JPEG so inline images stay small. */
function fileToCompressedDataUrl(file: File, maxSide = 1024, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Not a valid image"));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result ?? "");
    };
    reader.readAsDataURL(file);
  });
}

/** Preview that works for private buckets: `storage:` refs are shown through a signed URL. */
export function StoragePreview({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [url, setUrl] = useState(() => (src.startsWith("storage:") ? "" : resolveImageUrl(src)));
  const [dim, setDim] = useState(false);
  useEffect(() => {
    let alive = true;
    setDim(false);
    if (!src.startsWith("storage:")) {
      setUrl(resolveImageUrl(src));
      return;
    }
    void supabase.storage
      .from("product-images")
      .createSignedUrl(src.slice("storage:".length), 3600)
      .then(({ data }) => {
        if (alive) setUrl(data?.signedUrl ?? resolveImageUrl(src));
      });
    return () => {
      alive = false;
    };
  }, [src]);
  if (!url) return <div className="h-full w-full animate-pulse bg-muted" />;
  return (
    <img
      src={url}
      alt={alt}
      className={className}
      style={{ opacity: dim ? 0.25 : 1 }}
      onError={() => setDim(true)}
    />
  );
}

export function GalleryImagesField({ value, onChange, upload, max = 8 }: GalleryImagesFieldProps) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  /** Saves the list with every entry resolved (storage: / storage paths -> public URL), unique, non-empty. */
  const commit = (next: string[]) => {
    const seen = new Set<string>();
    onChange(
      next.map((s) => toStorageRef(s)).filter((src) => {
        if (!src || seen.has(src)) return false;
        seen.add(src);
        return true;
      }),
    );
  };

  const addMany = (incoming: string[]) => {
    const merged = value.map((s) => toStorageRef(s)).filter(Boolean);
    let skipped = 0;
    for (const raw of incoming) {
      const src = toStorageRef(raw);
      if (!src || merged.includes(src)) continue;
      if (merged.length >= max) {
        skipped++;
        continue;
      }
      merged.push(src);
    }
    if (skipped > 0) toast.info(`Maximum ${max} extra images. ${skipped} not added.`);
    commit(merged);
  };

  const addUrls = () => {
    const parts = url
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const good = parts.map((s) => toStorageRef(s)).filter(isUsableImage);
    if (good.length < parts.length) toast.error("Some entries were skipped. Use full image URLs.");
    if (good.length > 0) addMany(good);
    setUrl("");
  };

  const onUrlKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addUrls();
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image`);
        continue;
      }
      try {
        added.push(upload ? await upload(file) : await fileToCompressedDataUrl(file));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Could not add ${file.name}`);
      }
    }
    setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
    if (added.length > 0) addMany(added);
  };

  const remove = (i: number) => commit(value.filter((_, idx) => idx !== i));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    const a = next[i];
    const b = next[j];
    if (a === undefined || b === undefined) return;
    next[i] = b;
    next[j] = a;
    commit(next);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">
          More photos <span className="text-muted-foreground">(back, ingredients, usage)</span>
        </span>
        <span className="text-xs text-muted-foreground">
          {value.length}/{max}
        </span>
      </div>

      <div className="flex gap-2">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={onUrlKey}
          placeholder="Paste image URL(s), then press Add"
          aria-label="Add image URL"
        />
        <Button type="button" variant="outline" onClick={addUrls} disabled={!url.trim()}>
          <Plus size={16} /> Add
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus size={16} /> {busy ? "Adding…" : "Upload"}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
      </div>

      {value.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((src, i) => (
            <li
              key={`${i}-${src}`}
              className="group relative aspect-square overflow-hidden rounded-xl border bg-white"
            >
              <StoragePreview
                src={src}
                alt={`Extra photo ${i + 1}`}
                className="h-full w-full object-contain p-1"
              />
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => remove(i)}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black"
              >
                <X size={14} />
              </button>
              <div className="absolute inset-x-1 bottom-1 flex justify-between">
                <button
                  type="button"
                  aria-label="Move earlier"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 shadow disabled:opacity-30"
                >
                  <ArrowLeft size={13} />
                </button>
                <button
                  type="button"
                  aria-label="Move later"
                  disabled={i === value.length - 1}
                  onClick={() => move(i, 1)}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 shadow disabled:opacity-30"
                >
                  <ArrowRight size={13} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">
          No extra photos yet. The main image is always shown first.
        </p>
      )}
    </div>
  );
}