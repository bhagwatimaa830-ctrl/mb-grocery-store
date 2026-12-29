import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_BUCKET = "product-images";
const ABSOLUTE_URL = /^(https?:\/\/|data:|blob:|\/)/i;
const IMAGE_FILE = /\.(png|jpe?g|webp|gif|avif|svg)(\?.*)?$/i;

/**
 * Turns any stored image value into something an <img> can load:
 * - full URLs, data:/blob: URLs and site paths ("/assets/...") are returned as is
 * - "storage:<path>" and plain file paths in the `product-images` bucket become
 *   the Supabase public URL
 * Returns "" for empty/unusable values.
 */
export function resolveImageUrl(value: string | null | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  const isStorageRef = /^storage:/i.test(raw);
  if (!isStorageRef && ABSOLUTE_URL.test(raw)) return raw;
  if (!isStorageRef && !IMAGE_FILE.test(raw)) return raw;

  const cleanPath = raw
    .replace(/^storage:/i, "")
    .replace(/^\/+/, "")
    .replace(new RegExp(`^${STORAGE_BUCKET}/`), "");
  if (!cleanPath) return "";
  return supabase.storage.from(STORAGE_BUCKET).getPublicUrl(cleanPath).data.publicUrl;
}

const BUCKET_URL = new RegExp(
  `/storage/v1/object/(?:public|sign|authenticated)/${STORAGE_BUCKET}/([^?#]+)`,
  "i",
);

/**
 * What to SAVE in the database for a photo: a portable `storage:<path>` reference.
 * Public/signed bucket URLs (which can expire or be unreadable) and bare file paths are
 * converted back to `storage:<path>`; external URLs are kept as they are.
 */
export function toStorageRef(value: string | null | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  const stripBucket = (p: string) =>
    p.replace(/^\/+/, "").replace(new RegExp(`^${STORAGE_BUCKET}/`), "");
  if (/^storage:/i.test(raw)) return "storage:" + stripBucket(raw.slice(8));
  const fromUrl = BUCKET_URL.exec(raw)?.[1];
  if (fromUrl) return "storage:" + decodeURIComponent(fromUrl);
  if (!ABSOLUTE_URL.test(raw) && IMAGE_FILE.test(raw)) return "storage:" + stripBucket(raw);
  return raw;
}

type ProductGalleryProps = {
  /** Main image first, then extra gallery images. Empty/duplicate entries are ignored. */
  images: string[];
  name: string;
  veg?: boolean;
};

export function ProductGallery({ images, name, veg }: ProductGalleryProps) {
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const [active, setActive] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const swipeStart = useRef<number | null>(null);

  // All usable images in order (main image first), storage paths resolved to public URLs.
  const resolved = useMemo(() => {
    const seen = new Set<string>();
    return images.map(resolveImageUrl).filter((src) => {
      if (!src || seen.has(src)) return false;
      seen.add(src);
      return true;
    });
  }, [images]);
  const sourceKey = resolved.join("|");

  // Same list without images that failed to load.
  const list = useMemo(() => resolved.filter((src) => !failed.has(src)), [resolved, failed]);

  const count = list.length;
  const index = count === 0 ? 0 : Math.min(active, count - 1);
  const current = list[index];

  const go = (next: number) => {
    if (count < 2) return;
    setActive(((next % count) + count) % count);
  };

  // Start from the first image when a different product's images arrive.
  useEffect(() => {
    setActive(0);
  }, [sourceKey]);

  // Fade in the new main image; handle images that finished loading before React attached onLoad.
  useEffect(() => {
    setLoaded(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
  }, [current]);

  // Keep the active thumbnail visible in the row.
  useEffect(() => {
    thumbRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [index]);

  const markFailed = (src: string) =>
    setFailed((prev) => {
      if (prev.has(src)) return prev;
      const next = new Set(prev);
      next.add(src);
      return next;
    });

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swipeStart.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? index + 1 : index - 1);
  };

  const arrowClass =
    "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-800 shadow ring-1 ring-black/10 transition hover:bg-white";

  return (
    <div
      className="min-w-0 w-full"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
      aria-roledescription="carousel"
      aria-label={`${name} photos`}
    >
      {/* Large active image */}
      <div
        className="relative aspect-square w-full touch-pan-y select-none overflow-hidden rounded-2xl border border-black/5 bg-white"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
      >
        {veg !== undefined && (
          <span
            title={veg ? "Vegetarian" : "Non-vegetarian"}
            className={`absolute left-3 top-3 z-10 flex h-5 w-5 items-center justify-center rounded-sm border-2 bg-white ${
              veg ? "border-green-600" : "border-red-600"
            }`}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${veg ? "bg-green-600" : "bg-red-600"}`} />
          </span>
        )}

        {current ? (
          <img
            key={current}
            ref={imgRef}
            src={current}
            alt={`${name} — photo ${index + 1} of ${count}`}
            draggable={false}
            className="h-full w-full object-contain p-3"
            style={{ opacity: loaded ? 1 : 0, transition: "opacity 220ms ease" }}
            onLoad={() => setLoaded(true)}
            onError={() => markFailed(current)}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-neutral-400">
            No image available
          </div>
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              className={`${arrowClass} left-2`}
              onClick={() => go(index - 1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              className={`${arrowClass} right-2`}
              onClick={() => go(index + 1)}
            >
              <ChevronRight size={20} />
            </button>
            <span className="absolute bottom-2 right-3 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">
              {index + 1}/{count}
            </span>
          </>
        )}
      </div>

      {/* Thumbnail row (shown whenever there is more than one valid image) */}
      {count > 1 && (
        <div
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
          style={{ scrollbarWidth: "none" }}
          role="tablist"
          aria-label="Choose photo"
        >
          {list.map((src, i) => (
            <button
              key={src}
              ref={(el) => {
                thumbRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show photo ${i + 1}`}
              onClick={() => setActive(i)}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border bg-white transition ${
                i === index
                  ? "border-primary ring-2 ring-primary/40"
                  : "border-black/10 opacity-80 hover:opacity-100"
              }`}
            >
              <img
                src={src}
                alt=""
                loading="lazy"
                draggable={false}
                className="h-full w-full object-contain p-1"
                onError={() => markFailed(src)}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}