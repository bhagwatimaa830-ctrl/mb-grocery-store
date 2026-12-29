import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { supabase } from "@/integrations/supabase/client";
import { resolveImageUrl } from "./product-gallery";

const signedCache = new Map<string, { url: string; expiresAt: number }>();

/** Cached signed URL for a private-bucket path (valid ~1h), or "" if it cannot be signed. */
async function signedUrlFor(path: string): Promise<string> {
  const hit = signedCache.get(path);
  if (hit && hit.expiresAt > Date.now()) return hit.url;
  const { data } = await supabase.storage.from("product-images").createSignedUrl(path, 3600);
  if (!data?.signedUrl) return "";
  signedCache.set(path, { url: data.signedUrl, expiresAt: Date.now() + 50 * 60 * 1000 });
  return data.signedUrl;
}

const initialUrl = (src: string): string => {
  if (!src) return "";
  if (!src.startsWith("storage:")) return resolveImageUrl(src);
  return signedCache.get(src.slice("storage:".length))?.url ?? "";
};

type ResolvedImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  /** Saved value: https URL, `storage:<path>` or "" (empty = use the fallback). */
  src: string;
  /** Shown while loading, when `src` is empty, or if `src` fails to load. */
  fallback: string;
  alt: string;
};

/** <img> for saved photos: signs `storage:` refs, and never shows a broken-image icon. */
export function ResolvedImage({ src, fallback, alt, ...rest }: ResolvedImageProps) {
  const [url, setUrl] = useState(() => initialUrl(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    if (!src) {
      setUrl("");
      return;
    }
    if (!src.startsWith("storage:")) {
      setUrl(resolveImageUrl(src));
      return;
    }
    const path = src.slice("storage:".length);
    void signedUrlFor(path).then((signed) => {
      if (alive) setUrl(signed || resolveImageUrl(src));
    });
    return () => {
      alive = false;
    };
  }, [src]);

  const shown = failed || !url ? fallback : url;
  if (!shown) return null; // nothing to show (no photo and no fallback)
  return <img {...rest} src={shown} alt={alt} onError={() => setFailed(true)} />;
}