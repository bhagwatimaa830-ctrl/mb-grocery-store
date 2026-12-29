import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { adaptLiveCatalog } from "./live-catalog";
import { isMissingRelationError } from "./supabase-errors";
import { sanitizeHomeSettings } from "./home-settings";

const PHOTO_BUCKET = "product-images";
const BUCKET_URL = new RegExp(
  `/storage/v1/object/(?:public|sign|authenticated)/${PHOTO_BUCKET}/([^?#]+)`,
  "i",
);
const SIGN_SECONDS = 6 * 60 * 60;
const REUSE_IF_LONGER_THAN_MS = 30 * 60 * 1000;
// Re-using a signed URL keeps the picture's address stable between catalog refreshes,
// so the browser keeps it cached instead of re-downloading it every 30 seconds.
const signedCache = new Map<string, { url: string; expiresAt: number }>();

/** Bucket path for `storage:<path>` refs and old bucket URLs; null for external URLs. */
const storagePathOf = (value: string): string | null => {
  const raw = value.trim();
  if (/^storage:/i.test(raw))
    return raw
      .slice(8)
      .replace(/^\/+/, "")
      .replace(new RegExp(`^${PHOTO_BUCKET}/`), "");
  const fromUrl = BUCKET_URL.exec(raw)?.[1];
  return fromUrl ? decodeURIComponent(fromUrl) : null;
};

export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const db = createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const [p, v, c, s, b, hs] = await Promise.all([
    db.from("products").select("*").order("name").limit(500),
    db.from("variants").select("*").order("label").limit(1000),
    db.from("categories").select("*").order("sort_order").limit(100),
    db.from("store_settings").select("*").limit(1).maybeSingle(),
    db.from("banners").select("*").order("sort_order").limit(50),
    // Banner + yellow deal box (optional table: see home-settings.sql).
    db.from("home_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  const missingProducts = p.error && isMissingRelationError(p.error, "products");
  const missingVariants = v.error && isMissingRelationError(v.error, "variants");
  const missingCategories = c.error && isMissingRelationError(c.error, "categories");
  const missingSettings = s.error && isMissingRelationError(s.error, "store_settings");
  const missingBanners = b.error && isMissingRelationError(b.error, "banners");
  if (p.error && !missingProducts) throw p.error;
  if (v.error && !missingVariants) throw v.error;
  if (c.error && !missingCategories) throw c.error;
  if (s.error && !missingSettings) throw s.error;
  if (b.error && !missingBanners) throw b.error;
  if (hs.error && !isMissingRelationError(hs.error, "home_settings"))
    console.warn("Could not read home settings; using the defaults.", hs.error.message);

  if (
    missingProducts ||
    missingVariants ||
    missingCategories ||
    missingSettings ||
    missingBanners
  ) {
    console.warn(
      "Some catalog tables are unavailable; using available catalog data and safe fallbacks.",
    );
  }
  const catalog = adaptLiveCatalog({
    products: p.data ?? [],
    variants: v.data ?? [],
    categories: c.data ?? [],
    settings: missingSettings ? null : s.data,
    banners: b.data ?? [],
  });
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const resolve = async (url: string) => {
    const path = storagePathOf(url);
    if (!path) return url;
    // Photo files are admin-only in storage; the server signs the paths saved on products.
    const cached = signedCache.get(path);
    if (cached && cached.expiresAt - Date.now() > REUSE_IF_LONGER_THAN_MS) return cached.url;
    const { data, error } = await supabaseAdmin.storage
      .from(PHOTO_BUCKET)
      .createSignedUrl(path, SIGN_SECONDS);
    if (error) throw error;
    signedCache.set(path, { url: data.signedUrl, expiresAt: Date.now() + SIGN_SECONDS * 1000 });
    return data.signedUrl;
  };
  // One unreadable photo must not take the whole shop down: fall back to the built-in picture.
  const safe = async (url: string) => {
    try {
      return await resolve(url);
    } catch (error) {
      console.error("Could not prepare a store photo", error);
      return null;
    }
  };
  const products = await Promise.all(
    catalog.products.map(async (product) => ({
      ...product,
      image_url: product.image_url ? await safe(product.image_url) : null,
      // "More photos" need the same signing as the main photo.
      gallery_images: (
        await Promise.all((product.gallery_images ?? []).map((photo) => safe(photo)))
      ).filter((photo): photo is string => Boolean(photo)),
    })),
  );
  const banners = await Promise.all(
    catalog.banners.map(async (banner) => ({
      ...banner,
      image_url: banner.image_url ? await safe(banner.image_url) : null,
    })),
  );
  // Home banner + yellow deal box: photos are signed here, like product photos.
  const homeRaw = sanitizeHomeSettings(
    hs.error ? null : { banner: hs.data?.banner, deals: hs.data?.deals },
  );
  const signOrEmpty = async (url: string) => (url ? ((await safe(url)) ?? "") : "");
  const homeSettings = {
    banner: { ...homeRaw.banner, image: await signOrEmpty(homeRaw.banner.image) },
    deals: {
      ...homeRaw.deals,
      cards: await Promise.all(
        homeRaw.deals.cards.map(async (card) => ({ ...card, image: await signOrEmpty(card.image) })),
      ),
    },
  };
  return {
    ...catalog,
    categories: catalog.categories,
    products,
    banners,
    homeSettings,
  };
});