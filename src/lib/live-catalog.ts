import { z } from "zod";
import {
  categories as configuredCategories,
  defaultSettings,
  productImages,
  products as configuredProducts,
  type Banner,
  type Category,
  type Product,
  type StoreSettings,
} from "@/data/catalogData";

const LiveCategory = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string().nullable(),
  sort_order: z.number(),
  position: z.number(),
});

const LiveProduct = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  mrp: z.number().nullable(),
  unit: z.string().nullable(),
  stock: z.number(),
  category_id: z.string().nullable(),
  image_url: z.string().nullable(),
  is_active: z.boolean(),
});

const LiveVariant = z.object({
  id: z.string(),
  product_id: z.string(),
  label: z.string(),
  price: z.number(),
  mrp: z.number().nullable(),
  stock: z.number(),
  sku: z.string().nullable(),
});

const LiveBanner = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().nullable(),
  image_url: z.string().nullable(),
  link: z.string().nullable(),
  sort_order: z.number(),
  is_active: z.boolean(),
});

const LiveSettings = z.object({
  store_name: z.string(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  delivery_fee: z.number(),
  free_delivery_above: z.number(),
  is_open: z.boolean(),
});

type LiveCategoryRow = z.infer<typeof LiveCategory>;
type LiveProductRow = z.infer<typeof LiveProduct>;
type LiveVariantRow = z.infer<typeof LiveVariant>;
type LiveBannerRow = z.infer<typeof LiveBanner>;

export function adaptLiveCatalog(input: {
  categories: unknown;
  products: unknown;
  variants: unknown;
  banners: unknown;
  settings: unknown;
}) {
  const liveCategories = z.array(LiveCategory).parse(input.categories ?? []);
  const liveProducts = z.array(LiveProduct).parse(input.products ?? []);
  const liveVariants = z.array(LiveVariant).parse(input.variants ?? []);
  const liveBanners = z.array(LiveBanner).parse(input.banners ?? []);
  const liveSettings = input.settings === null ? null : LiveSettings.parse(input.settings);

  const categoryConfig = new Map(configuredCategories.map((category) => [category.id, category]));
  const sampleProductNames = new Set(
    configuredProducts.map((product) => product.name.toLowerCase()),
  );
  const normalizedCategories: Category[] = liveCategories.map((row) => {
    const config = row.slug ? categoryConfig.get(row.slug) : undefined;
    return {
      id: row.id,
      slug: row.slug ?? undefined,
      name: row.name,
      section: config?.section ?? "Shop by category",
      image_index:
        config?.image_index ?? Math.abs(row.sort_order) % Math.max(1, productImages.length),
      subcategories: config?.subcategories ?? [],
      position: row.sort_order,
      visible: true,
    };
  });
  const categoryById = new Map(normalizedCategories.map((category) => [category.id, category]));
  const variantsByProduct = new Map<string, LiveVariantRow[]>();
  for (const variant of liveVariants) {
    const variants = variantsByProduct.get(variant.product_id) ?? [];
    variants.push(variant);
    variantsByProduct.set(variant.product_id, variants);
  }

  const normalizedProducts: Product[] = liveProducts.map((row, index) => {
    const category = row.category_id ? categoryById.get(row.category_id) : undefined;
    const liveProductVariants = variantsByProduct.get(row.id) ?? [];
    const variants = liveProductVariants.map((variant) => ({
      id: variant.id,
      product_id: variant.product_id,
      pack_size: variant.label,
      price: variant.price,
      mrp: variant.mrp ?? row.mrp ?? variant.price,
      stock: variant.stock,
      sku: variant.sku ?? variant.id,
    }));
    if (variants.length === 0) {
      variants.push({
        id: `display-${row.id}`,
        product_id: row.id,
        pack_size: row.unit ?? "1 pc",
        price: row.price,
        mrp: row.mrp ?? row.price,
        stock: row.stock,
        sku: `display-${row.id}`,
      });
    }
    return {
      id: row.id,
      name: row.name,
      brand: "",
      category_id: row.category_id ?? "",
      subcategory: category?.subcategories[0] ?? "",
      description: row.description ?? "",
      image_index: category?.image_index ?? index % Math.max(1, productImages.length),
      image_url: row.image_url,
      gallery_images: [],
      tag: "",
      specifications: {
        ...(row.unit ? { "Pack size": row.unit } : {}),
        "Country of origin": "India",
      },
      is_veg: !/\b(chicken|mutton|fish|seafood)\b/i.test(row.name),
      featured: true,
      is_demo: sampleProductNames.has(row.name.toLowerCase()) || liveProductVariants.length === 0,
      active: row.is_active,
      variants,
    };
  });

  const normalizedBanners: Banner[] = liveBanners.map((row, index) => {
    const link = row.link?.startsWith("/") ? row.link : null;
    const linkedCategoryId = link?.match(/^\/category\/([^/?#]+)/)?.[1] ?? null;
    const linkedCategory = linkedCategoryId
      ? normalizedCategories.find((category) => category.id === linkedCategoryId)
      : undefined;
    return {
      id: row.id,
      link,
      placement: row.sort_order === 0 ? "hero" : "offer",
      eyebrow: "",
      title: row.title,
      subtitle: row.subtitle ?? "",
      action_label: "Shop now",
      category_id: linkedCategory?.id ?? null,
      tone: ["yellow", "pink", "blue"][index % 3],
      image_url: row.image_url,
      image_indexes: linkedCategory ? [linkedCategory.image_index] : [],
      position: row.sort_order,
      active: row.is_active,
    };
  });

  const settings: StoreSettings = liveSettings
    ? {
        ...defaultSettings,
        name: liveSettings.store_name,
        contact_number: liveSettings.phone ?? "",
        delivery_fee: liveSettings.delivery_fee,
        free_delivery_above: liveSettings.free_delivery_above,
        accepting_orders: liveSettings.is_open,
      }
    : defaultSettings;

  return {
    categories: normalizedCategories,
    products: normalizedProducts,
    banners: normalizedBanners,
    settings,
  };
}

export type LiveCatalogRows = {
  categories: LiveCategoryRow[];
  products: LiveProductRow[];
  variants: LiveVariantRow[];
  banners: LiveBannerRow[];
};
