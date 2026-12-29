import { queryOptions } from "@tanstack/react-query";
import { getCatalog } from "./catalog.functions";
import { resolveImageUrl } from "@/components/grocery/product-gallery";
import type { Product } from "@/data/catalogData";

/**
 * Cleans a product's pictures once, at the data layer:
 * - `storage:<path>` and `product-images` bucket paths -> Supabase public URLs
 * - image_url falls back to the first gallery image when it is empty
 * - gallery_images is always a clean, unique string[] of resolved URLs
 */
function withResolvedImages(product: Product): Product {
  const gallery: string[] = product.gallery_images ?? [];
  const resolvedGallery: string[] = [...new Set(gallery.map(resolveImageUrl).filter(Boolean))];
  const mainImage = resolveImageUrl(product.image_url) || resolvedGallery[0] || "";
  return {
    ...product,
    image_url: (mainImage || null) as Product["image_url"],
    gallery_images: resolvedGallery,
  };
}

export const catalogQuery = queryOptions({
  queryKey: ["catalog"],
  queryFn: async () => {
    const catalog = await getCatalog();
    return { ...catalog, products: catalog.products.map(withResolvedImages) };
  },
  staleTime: 15000,
  refetchInterval: 30000,
});