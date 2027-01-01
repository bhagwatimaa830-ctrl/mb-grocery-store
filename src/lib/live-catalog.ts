import { z } from "zod";
import {
  categories as configuredCategories,
  defaultSettings,
  productImages,
  type Banner,
  type Category,
  type Product,
  type StoreSettings,
} from "@/data/catalogData";

const LiveCategory = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string().nullable(),
  sort_order: z.number().nullable(),
  position: z.number().nullable(),
  section: z.string().nullable().optional(),
  image_index: z.number().nullable().optional(),
  subcategories: z.array(z.string()).nullable().optional(),
  visible: z.boolean().nullable().optional(),
  collage_images: z.array(z.string()).nullable().optional(),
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
  // Extra "More photos" saved from the admin form (missing/null -> no extra photos).
  gallery_images: z.array(z.string()).nullable().optional(),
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
  // Added by phase1_03_store_settings.sql. Optional so the app still loads before it is run.
  eta: z.number().nullable().optional(),
  minimum_order: z.number().nullable().optional(),
  opening_hours: z.string().nullable().optional(),
  handling_fee: z.number().nullable().optional(),
  replacement_policy: z.string().nullable().optional(),
  serviceable_pincodes: z.array(z.string()).nullable().optional(),
  cancellation_statuses: z.array(z.string()).nullable().optional(),
});

type LiveCategoryRow = z.infer<typeof LiveCategory>;
type LiveProductRow = z.infer<typeof LiveProduct>;
type LiveVariantRow = z.infer<typeof LiveVariant>;
type LiveBannerRow = z.infer<typeof LiveBanner>;

function rows<T extends z.ZodTypeAny>(schema: T, input: unknown, label: string): z.infer<T>[] {
  return z
    .array(z.unknown())
    .parse(input ?? [])
    .flatMap((row) => {
      const r = schema.safeParse(row);
      if (!r.success) console.error(`Bad ${label} row skipped`, r.error.issues);
      return r.success ? [r.data] : [];
    });
}

export function adaptLiveCatalog(input: {
  categories: unknown;
  products: unknown;
  variants: unknown;
  banners: unknown;
  settings: unknown;
}) {
  const liveCategories = rows(LiveCategory, input.categories, "category");
  const liveProducts = rows(LiveProduct, input.products, "product");
  const liveVariants = rows(LiveVariant, input.variants, "variant");
  const liveBanners = rows(LiveBanner, input.banners, "banner");
  const liveSettings = input.settings === null ? null : LiveSettings.parse(input.settings);

  const categoryConfig = new Map(configuredCategories.map((category) => [category.id, category]));
  const normalizedCategories: Category[] = liveCategories.map((row) => {
    const config = row.slug ? categoryConfig.get(row.slug) : undefined;
    return {
      id: row.id,
      ...(row.slug ? { slug: row.slug } : {}),
      name: row.name,
      section: row.section ?? config?.section ?? "Shop by category",
      image_index:
        row.image_index ??
        config?.image_index ??
        Math.abs(row.sort_order ?? 0) % Math.max(1, productImages.length),
      subcategories: row.subcategories ?? config?.subcategories ?? [],
      position: row.sort_order ?? 0,
      visible: row.visible ?? true,
      collage_images: row.collage_images ?? [],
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
      gallery_images: row.gallery_images ?? [],
      tag: "",
      specifications: {
        ...(row.unit ? { "Pack size": row.unit } : {}),
        "Country of origin": "India",
      },
      is_veg: !/\b(chicken|mutton|fish|seafood)\b/i.test(row.name),
      featured: true,
      // "Sample" = nothing real to sell: no variant rows AND no price. Never decided by name.
      // A product with a price but no variant rows is sold as a single pack (its own price and
      // stock), so it stays orderable.
      is_demo: liveProductVariants.length === 0 && row.price <= 0,
      // A product with no positive price is hidden from customers (still listed as "Hidden" in
      // the admin) instead of being sold for ₹0.
      active: row.is_active && variants.some((variant) => variant.price > 0),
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
      tone: ["yellow", "pink", "blue"][index % 3] ?? "yellow",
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
        store_address: liveSettings.address ?? "",
        serviceable_pincodes: liveSettings.serviceable_pincodes ?? [],
        ...(liveSettings.eta != null ? { eta: liveSettings.eta } : {}),
        ...(liveSettings.minimum_order != null ? { minimum_order: liveSettings.minimum_order } : {}),
        ...(liveSettings.opening_hours ? { opening_hours: liveSettings.opening_hours } : {}),
        ...(liveSettings.handling_fee != null ? { handling_fee: liveSettings.handling_fee } : {}),
        ...(liveSettings.replacement_policy
          ? { replacement_policy: liveSettings.replacement_policy }
          : {}),
        ...(liveSettings.cancellation_statuses?.length
          ? { cancellation_statuses: liveSettings.cancellation_statuses }
          : {}),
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