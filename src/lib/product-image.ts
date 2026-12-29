import { productImages, type Product } from "@/data/catalogData";
import { resolveImageUrl } from "@/components/grocery/product-gallery";

/**
 * The picture to show for a product on cards, lists and tables:
 * saved image_url first, then gallery_images[0] (and the rest), with
 * `storage:` / bucket paths resolved to Supabase public URLs.
 * The bundled sample image is used only when the product has no real image.
 */
export function productImageUrl(p: Product): string {
  const gallery: string[] = p.gallery_images ?? [];
  const candidates: (string | null | undefined)[] = [p.image_url, ...gallery];
  for (const candidate of candidates) {
    const url = resolveImageUrl(candidate);
    if (url) return url;
  }
  return productImages[p.image_index] ?? "";
}