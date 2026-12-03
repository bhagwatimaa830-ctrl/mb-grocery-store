import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { adaptLiveCatalog } from "./live-catalog";
import { isMissingRelationError } from "./supabase-errors";
import {
  categories as configuredCategories,
  products as configuredProducts,
} from "@/data/catalogData";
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
  const [p, v, c, s, b] = await Promise.all([
    db.from("products").select("*").order("name").limit(500),
    db.from("variants").select("*").order("label").limit(1000),
    db.from("categories").select("*").order("sort_order").limit(100),
    db.from("store_settings").select("*").limit(1).maybeSingle(),
    db.from("banners").select("*").order("sort_order").limit(50),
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
  const useConfiguredCatalog = Boolean(missingProducts || missingCategories);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const resolve = async (url: string) => {
    if (!url.startsWith("storage:")) return url;
    // Photo files are admin-only in storage; the server signs the paths saved on products.
    const { data, error } = await supabaseAdmin.storage
      .from("product-images")
      .createSignedUrl(url.slice(8), 3600);
    if (error) throw error;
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
    (useConfiguredCatalog ? configuredProducts : catalog.products).map(async (product) => ({
      ...product,
      image_url: product.image_url ? await safe(product.image_url) : null,
    })),
  );
  const banners = await Promise.all(
    catalog.banners.map(async (banner) => ({
      ...banner,
      image_url: banner.image_url ? await safe(banner.image_url) : null,
    })),
  );
  return {
    ...catalog,
    categories: useConfiguredCatalog ? configuredCategories : catalog.categories,
    products,
    banners,
  };
});
