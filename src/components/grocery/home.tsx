import { useEffect, useState, type CSSProperties, type SyntheticEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Cookie,
  CupSoda,
  Grid2X2,
  Leaf,
  MapPin,
  Mic,
  Milk,
  Search,
  ShoppingBag,
  Sparkles,
  UserRound,
  Wheat,
} from "lucide-react";import { useStore } from "./store";
import { ProductCard } from "./product-card";
import { productImageUrl } from "@/lib/product-image";
import { ResolvedImage } from "./resolved-image";
import { useCategoryCollages } from "./collage-photos";
import { useCategoryIcons, resolveCategoryIconPicture } from "./category-icons";
import {
  getBestsellerMetrics,
  useStoreSettings,
  type BestsellerMetrics,
} from "./store-settings";
import { money, productImages, type Category, type Product } from "@/data/catalogData";
import type { DealCard, ThemeName } from "@/lib/home-settings";

const FALLBACK_IMAGE: string = productImages[0] ?? "";

/**
 * onError handler: swaps a broken image for a safe fallback once,
 * and hides the image if even the fallback fails (no broken-image icon).
 */
export function handleImgError(
  e: SyntheticEvent<HTMLImageElement>,
  fallback: string = FALLBACK_IMAGE,
) {
  const img = e.currentTarget;
  if (img.dataset["fallbackApplied"] === "1" || !fallback) {
    img.style.visibility = "hidden";
    return;
  }
  img.dataset["fallbackApplied"] = "1";
  img.src = fallback;
}

/** Picture for a product: uploaded URL first, then the bundled image by index. */
export function productPicture(p: Product): string {
  return productImageUrl(p) || FALLBACK_IMAGE;
}

type CollageItem = { src: string; fit: "product" | "filler" | "custom" | "empty" };

/**
 * Four collage pictures for a category. Slots the admin filled in (custom photos, kept as
 * saved so `storage:` refs can be signed when shown) come first in their own position; empty
 * slots use the category's own active products. Slots with nothing to show stay clean/blank
 * (no captioned category artwork inside the tiles) - only a category with no products and no
 * custom photos shows `categoryPicture` (custom category photo, else the built-in one).
 */
function collagePictures(
  category: Category,
  products: Product[],
  custom: readonly string[] = [],
  categoryPicture: string = FALLBACK_IMAGE,
): CollageItem[] {
  const productPictures = products
    .filter((p) => p.active && p.category_id === category.id)
    .map(productPicture);
  let nextProduct = 0;
  const items: CollageItem[] = [];
  for (let slot = 0; slot < 4; slot++) {
    const own = (custom[slot] ?? "").trim();
    if (own) {
      items.push({ src: own, fit: "custom" });
      continue;
    }
    const product = productPictures[nextProduct++];
    items.push(product ? { src: product, fit: "product" } : { src: "", fit: "empty" });
  }
  if (items.every((item) => item.fit === "empty") && categoryPicture) {
    items[0] = { src: categoryPicture, fit: "filler" };
  }
  return items;
}

function buildBestsellerStyles(m: BestsellerMetrics) {
  // The "+X more" pill straddles the bottom edge of the photo grid; the title makes room for it.
  const pillHeight = m.pillFont + m.pillPadY * 2 + 2;
  const title: CSSProperties = {
    marginTop: m.titleMarginTop + 2,
    textAlign: "center",
    fontSize: m.titleFont,
    fontWeight: 700,
    letterSpacing: "-0.01em",
    lineHeight: 1.2,
    color: "#111827",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  };
  return {
    grid: {
      display: "grid",
      gridTemplateColumns: `repeat(auto-fill, minmax(${m.minCard}px, ${m.maxCard}px))`,
      justifyContent: "start",
      gap: `${m.rowGap}px ${m.colGap}px`,
      width: "100%",
      maxWidth: "100%",
      margin: 0,
    },
    // One soft grey card holds the photo grid, the badge and the title.
    card: {
      display: "flex",
      flexDirection: "column",
      alignItems: "stretch",
      justifyContent: "flex-start",
      minWidth: 0,
      width: "auto",
      height: "auto",
      minHeight: 0,
      boxSizing: "border-box",
      padding: `${m.pad}px ${m.pad}px ${m.pad + 4}px`,
      margin: 0,
      background: "#f4f5f7",
      border: "1px solid rgba(0,0,0,0.07)",
      borderRadius: m.cardRadius,
      boxShadow: "0 1px 3px rgba(16,24,40,0.06)",
    },
    collage: {
      position: "relative",
      display: "block",
      width: "100%",
      height: "auto",
      minHeight: 0,
      aspectRatio: "auto",
      boxSizing: "border-box",
      padding: 0,
      margin: 0,
      background: "transparent",
      border: 0,
      borderRadius: 0,
      overflow: "visible",
    },
    innerGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: m.innerGap,
      width: "100%",
    },
    cell: {
      aspectRatio: "1 / 1",
      width: "100%",
      height: "auto",
      overflow: "hidden",
      borderRadius: m.cellRadius,
      background: "#fff",
    },
    img: {
      position: "static",
      display: "block",
      width: "100%",
      height: "100%",
      maxWidth: "none",
      borderRadius: 0,
      aspectRatio: "auto",
    },
    pill: {
      position: "absolute",
      left: "50%",
      right: "auto",
      top: "auto",
      bottom: 0,
      transform: "translate(-50%, 50%)",
      zIndex: 1,
      whiteSpace: "nowrap",
      padding: `${m.pillPadY}px ${m.pillPadX}px`,
      borderRadius: 999,
      background: "#fff",
      color: "#1f2937",
      fontSize: m.pillFont,
      fontWeight: 700,
      lineHeight: 1,
      boxShadow: "0 2px 6px rgba(16,24,40,0.14)",
      border: "1px solid rgba(0,0,0,0.08)",
    },
    title,
    titleAfterPill: { ...title, marginTop: m.titleMarginTop + 2 + Math.ceil(pillHeight / 2) },
  } satisfies Record<string, CSSProperties>;
}

const productRowStyles = {
  row: {
    display: "flex",
    flexWrap: "nowrap",
    gap: 12,
    overflowX: "auto",
    overflowY: "hidden",
    paddingBottom: 8,
    scrollSnapType: "x proximity",
    scrollBehavior: "smooth",
    overscrollBehaviorX: "contain",
    touchAction: "pan-x pan-y",
    WebkitOverflowScrolling: "touch",
    scrollbarWidth: "none",
  },
  item: {
    flex: "0 0 auto",
    width: "clamp(140px, 42vw, 176px)",
    minWidth: 0,
    scrollSnapAlign: "start",
  },
} satisfies Record<string, CSSProperties>;

/** "60" -> "₹60"; any other text is shown as typed. */
const formatPrice = (value: string): string => {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) ? money(n) : value;
};

/**
 * One colour theme styles the whole top section (header + banner / deals box) as a single block.
 * Dark themes use white text; the light themes (yellow, white) use dark text.
 */
type TopTheme = {
  bg: string;
  shadow: string;
  /** Main text / icon colour (also the active tab underline). */
  text: string;
  /** Softer text: location, inactive tabs, subtitles. */
  sub: string;
  accent: string;
  logoBg: string;
  logoColor: string;
  iconBg: string;
  iconColor: string;
  searchBg: string;
  pillBg: string;
  pillText: string;
  heroBg: string;
  heroBorder: string;
  buttonBg: string;
  buttonText: string;
};

const DARK_BASE = {
  text: "#ffffff",
  sub: "rgba(255,255,255,0.74)",
  accent: "#FFD600",
  logoBg: "#FFD600",
  logoColor: "#0A1931",
  iconBg: "rgba(255,255,255,0.12)",
  iconColor: "#ffffff",
  searchBg: "#ffffff",
  pillBg: "rgba(255,255,255,0.16)",
  pillText: "#ffffff",
  heroBg: "rgba(255,255,255,0.12)",
  heroBorder: "1px solid rgba(255,255,255,0.18)",
  buttonBg: "#ffffff",
};

const TOP_THEMES: Record<ThemeName, TopTheme> = {
  blue: {
    ...DARK_BASE,
    bg: "linear-gradient(180deg, #0B1D3A 0%, #12306b 38%, #1c4fb8 100%)",
    shadow: "0 8px 22px rgba(19,48,106,0.35)",
    buttonText: "#0A1931",
  },
  red: {
    ...DARK_BASE,
    bg: "linear-gradient(180deg, #4a0610 0%, #7a0b19 40%, #b3121f 100%)",
    shadow: "0 8px 22px rgba(122,11,25,0.35)",
    buttonText: "#7a0b19",
  },
  green: {
    ...DARK_BASE,
    bg: "linear-gradient(180deg, #053d20 0%, #0b5d2a 40%, #16a34a 100%)",
    shadow: "0 8px 22px rgba(11,93,42,0.35)",
    buttonText: "#064e2a",
  },
  yellow: {
    bg: "linear-gradient(180deg, #FFF200 0%, #FFD600 60%, #FFA600 100%)",
    shadow: "0 8px 22px rgba(255,180,0,0.25)",
    text: "#0a1931",
    sub: "rgba(10,25,49,0.75)",
    accent: "#14532d",
    logoBg: "#ffffff",
    logoColor: "#0A1931",
    iconBg: "rgba(255,255,255,0.7)",
    iconColor: "#0a1931",
    searchBg: "#ffffff",
    pillBg: "#ffffff",
    pillText: "#0a1931",
    heroBg: "rgba(255,255,255,0.45)",
    heroBorder: "1px solid rgba(10,25,49,0.1)",
    buttonBg: "#0A1931",
    buttonText: "#ffffff",
  },
  white: {
    bg: "#ffffff",
    shadow: "0 4px 16px rgba(15,23,42,0.08), 0 0 0 1px rgba(15,23,42,0.08)",
    text: "#0a1931",
    sub: "#64748b",
    accent: "#12803f",
    logoBg: "#FFD600",
    logoColor: "#0A1931",
    iconBg: "#f1f5f9",
    iconColor: "#0a1931",
    searchBg: "#f1f5f9",
    pillBg: "#f1f5f9",
    pillText: "#0a1931",
    heroBg: "#f6f7f9",
    heroBorder: "1px solid rgba(15,23,42,0.08)",
    buttonBg: "#0A1931",
    buttonText: "#ffffff",
  },
};

/** "Up to 75% OFF" -> dark "Up to" half + green "75% OFF" half; other text -> one green chip. */
function DealTag({ tag }: { tag: string }) {
  if (!tag) return <span className="h-[18px]" />;
  const m = /^(up to)\s+(.+)$/i.exec(tag);
  return (
    <span className="mx-auto inline-flex items-center overflow-hidden whitespace-nowrap rounded-md shadow-sm">
      {m?.[1] && (
        <span
          className="px-1.5 py-0.5 text-[9px] font-bold text-white"
          style={{ backgroundColor: "#262626" }}
        >
          {m[1]}
        </span>
      )}
      <span
        className="px-1.5 py-0.5 text-[9px] font-extrabold text-white"
        style={{ backgroundColor: "#56D62B" }}
      >
        {m?.[2] ?? tag}
      </span>
    </span>
  );
}

/** Old price struck through (dark chip) + new price (green chip). */
function PriceChips({
  oldPrice,
  newPrice,
  large = false,
}: {
  oldPrice: string;
  newPrice: string;
  large?: boolean;
}) {
  if (!oldPrice && !newPrice) return null;
  return (
    <div
      className={`flex ${large ? "flex-col items-center gap-1" : "items-center justify-center gap-1.5"}`}
    >
      {oldPrice && (
        <span
          className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white line-through"
          style={{ backgroundColor: "#262626" }}
        >
          {formatPrice(oldPrice)}
        </span>
      )}
      {newPrice && (
        <span
          className={`rounded-md font-black text-white shadow-sm ${
            large ? "px-2.5 py-0.5 text-sm" : "px-2 py-0.5 text-xs"
          }`}
          style={{ backgroundColor: "#56D62B" }}
        >
          {formatPrice(newPrice)}
        </span>
      )}
    </div>
  );
}

/** The product's real selling price and MRP (mrp = 0 when there is no discount). */
function realRates(p: Product): { price: number; mrp: number } {
  const v = p.variants[0];
  const price = v?.price ?? 0;
  return { price, mrp: v && v.mrp > price ? v.mrp : 0 };
}

const discountPercent = (price: number, mrp: number): number =>
  mrp > price && mrp > 0 ? Math.round((1 - price / mrp) * 100) : 0;

type FeaturedSlide = {
  key: string;
  title: string;
  oldPrice: string;
  newPrice: string;
  tag: string;
  image: string;
  /** Clean photo shown when `image` is empty or fails to load. */
  fallback: string;
  productId: string | null;
  categoryId: string;
};

/** The tall "Bachat Deals" card: its deals slide automatically, one after another. */
function FeaturedDealSlider({ slides, label }: { slides: FeaturedSlide[]; label: string }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % slides.length), 3000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const index = slides.length > 0 ? active % slides.length : 0;

  return (
    <div
      className="relative row-span-2 overflow-hidden rounded-2xl text-center"
      style={{
        background: "#ffffff",
        color: "#171717",
        boxShadow: "0 3px 10px rgba(0,0,0,0.12), 0 0 0 1px rgba(15,23,42,0.06)",
      }}
    >
      <div
        className="flex h-full w-full transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide) => {
          const body = (
            <div className="flex h-full flex-col p-2.5 pb-5 pt-3">
              {label && (
                <div className="text-[10px] font-black uppercase tracking-wider opacity-90">
                  {label}
                </div>
              )}
              <div className="mt-1.5">
                <PriceChips oldPrice={slide.oldPrice} newPrice={slide.newPrice} large />
              </div>
              <h3 className="mt-2 line-clamp-2 text-[13px] font-extrabold leading-[1.2]">
                {slide.title}
              </h3>
              {slide.tag && (
                <div className="mt-1.5">
                  <DealTag tag={slide.tag} />
                </div>
              )}
              <div className="mt-2 flex flex-1 items-end justify-center">
                <ResolvedImage
                  src={slide.image}
                  fallback={slide.fallback}
                  alt={slide.title}
                  className="h-28 w-full object-contain sm:h-36"
                />
              </div>
            </div>
          );
          const cls = "block h-full w-full shrink-0";
          if (slide.productId)
            return (
              <Link key={slide.key} className={cls} to="/product/$id" params={{ id: slide.productId }}>
                {body}
              </Link>
            );
          return slide.categoryId ? (
            <Link key={slide.key} className={cls} to="/category/$id" params={{ id: slide.categoryId }}>
              {body}
            </Link>
          ) : (
            <Link key={slide.key} className={cls} to="/categories">
              {body}
            </Link>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
          {slides.map((slide, i) => (
            <span
              key={slide.key}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: i === index ? 14 : 6,
                background: i === index ? "#171717" : "rgba(23,23,23,0.25)",
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CategoryTile({ category }: { category: Category }) {
  const { products } = useStore();
  const customIcons = useCategoryIcons();
  const entry = customIcons[category.id];
  const custom = entry?.image ?? "";
  // A custom photo that already has its own background fills the whole card (no 2nd colour);
  // plain white-background photos are padded and blended into the card colour instead.
  const fillCard = Boolean(custom) && (entry?.fill ?? true);
  // Shown when there is no custom photo, or the custom photo cannot load.
  const defaultPicture = resolveCategoryIconPicture(category, {}, products, FALLBACK_IMAGE);

  return (
    <Link
      className="block text-center text-[12px] font-semibold leading-tight text-neutral-800"
      to="/category/$id"
      params={{ id: category.id }}
    >
      <div
        className={`mb-2 grid aspect-square place-items-center overflow-hidden rounded-xl bg-[#e8f0fe] ${
          fillCard ? "" : "p-1.5"
        }`}
      >
        <ResolvedImage
          src={custom}
          fallback={defaultPicture}
          alt={category.name}
          loading="lazy"
          width="384"
          height="384"
          className={
            fillCard ? "h-full w-full object-cover" : "h-full w-full object-contain mix-blend-multiply"
          }
        />
      </div>
      <span className="line-clamp-2">{category.name}</span>
    </Link>
  );
}

export function Home() {
  const { products, categories, location, user, totals, homeSettings } = useStore();
  const nav = useNavigate();
  const [query, setQuery] = useState("");
  const storeSettings = useStoreSettings();
  const categoryCollages = useCategoryCollages();
  const categoryIcons = useCategoryIcons();
  const banner = homeSettings.banner;
  const deals = homeSettings.deals;
  const bs = buildBestsellerStyles(getBestsellerMetrics(storeSettings.bestsellerScale));
  const freeAbove = storeSettings.freeDeliveryThreshold;
  const [tab, setTab] = useState("All");
 const tabs = [
    ["All", Grid2X2],
    ["Kirana", Wheat],
    ["Snacks", Cookie],
    ["Drinks", CupSoda],
    ["Dairy", Milk],
    ["Household", Sparkles],
  ] as const;

  // The home page has its own navy header, so the shell's white header is hidden here (see navy-theme.css).
  useEffect(() => {
    document.body.classList.add("home-navy");
    return () => document.body.classList.remove("home-navy");
  }, []);

  const sections = [...new Set(categories.filter((c) => c.visible).map((c) => c.section))];
  const bestsellerIds = ["vegetables", "oil", "dairy", "bakery", "chips", "atta"];

  const preferredBestsellers = bestsellerIds
    .map((id) => categories.find((c) => c.id === id || c.slug === id))
    .filter((c): c is Category => c !== undefined);
  const extraBestsellers = categories.filter(
    (c) => c.visible && !preferredBestsellers.some((p) => p.id === c.id),
  );
  const bestsellerCats = [...preferredBestsellers, ...extraBestsellers].slice(
    0,
    storeSettings.bestsellerCount,
  );

  const collection =
    tab === "Beauty"
      ? "Beauty & Personal Care"
      : tab === "Electronics"
        ? "Household Essentials"
        : tab === "Winter"
          ? "Snacks & Drinks"
          : tab === "Decor"
            ? "Household Essentials"
            : tab === "Gifting"
              ? "Snacks & Drinks"
              : "";

  // Banner: admin photo, otherwise the first product's photo.
  const firstProduct = products.find((p) => p.active);
  const defaultBannerImage = firstProduct ? productPicture(firstProduct) : FALLBACK_IMAGE;
  const bannerCategoryId = categories.some((c) => c.id === banner.categoryId)
    ? banner.categoryId
    : "";
  const bannerButtonClass =
    "mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold shadow-md sm:text-sm";
  const liveProducts = products.filter((p) => p.active);

  /** "Up to X% OFF" from the best real discount among a category's products ("" = none). */
  const categoryDiscountTag = (categoryId: string): string => {
    const best = liveProducts
      .filter((p) => p.category_id === categoryId)
      .reduce((max, p) => {
        const r = realRates(p);
        return Math.max(max, discountPercent(r.price, r.mrp));
      }, 0);
    return best > 0 ? `Up to ${best}% OFF` : "";
  };

  /** A real product photo of the category (clean, no captioned category artwork). */
  const categoryPhoto = (categoryId: string): string => {
    const own = liveProducts.find((p) => p.category_id === categoryId);
    if (own) return productPicture(own);
    const cat = categories.find((c) => c.id === categoryId);
    return cat
      ? resolveCategoryIconPicture(cat, categoryIcons, products, FALLBACK_IMAGE)
      : FALLBACK_IMAGE;
  };

  const toCategoryCard = (c: Category): DealCard => ({
    title: c.name,
    oldPrice: "",
    newPrice: "",
    tag: categoryDiscountTag(c.id),
    image: "",
    categoryId: c.id,
  });

  // Small cards (right side): the admin's cards 2-5, topped up with categories when there are few.
  const categoryCards = categories.filter((c) => c.visible).map(toCategoryCard);
  const adminCards: DealCard[] = deals.cards.map((c) => ({
    ...c,
    tag: c.tag || categoryDiscountTag(c.categoryId),
  }));
  const smallCards: DealCard[] =
    adminCards.length > 0
      ? [
          ...adminCards.slice(1, 5),
          ...categoryCards.filter((c) => !adminCards.some((a) => a.categoryId === c.categoryId)),
        ].slice(0, 4)
      : categoryCards.slice(0, 4);

  // Tall "Bachat Deals" card (left side): slides through the admin's first card and the best
  // real discounts; with nothing else available it shows the first category.
  const firstAdminCard = adminCards[0];
  const adminSlides: FeaturedSlide[] = firstAdminCard
    ? [
        {
          key: "admin-card",
          title:
            firstAdminCard.title ||
            categories.find((c) => c.id === firstAdminCard.categoryId)?.name ||
            "",
          oldPrice: firstAdminCard.oldPrice,
          newPrice: firstAdminCard.newPrice,
          tag: firstAdminCard.tag,
          image: firstAdminCard.image,
          fallback: categoryPhoto(firstAdminCard.categoryId),
          productId: null,
          categoryId: categories.some((c) => c.id === firstAdminCard.categoryId)
            ? firstAdminCard.categoryId
            : "",
        },
      ]
    : [];
  const productSlides: FeaturedSlide[] = liveProducts
    .map((p) => ({ p, rates: realRates(p) }))
    .sort(
      (a, b) =>
        discountPercent(b.rates.price, b.rates.mrp) - discountPercent(a.rates.price, a.rates.mrp),
    )
    .map(({ p, rates }) => ({
      key: `product-${p.id}`,
      title: p.name,
      oldPrice: rates.mrp > 0 ? String(rates.mrp) : "",
      newPrice: rates.price > 0 ? String(rates.price) : "",
      tag: "",
      image: productPicture(p),
      fallback: FALLBACK_IMAGE,
      productId: p.id,
      categoryId: "",
    }));
  const featuredSlides: FeaturedSlide[] = [
    ...adminSlides,
    ...productSlides.slice(0, adminSlides.length > 0 ? 4 : 5),
  ];
  const fallbackCategoryCard = categoryCards[0];
  if (featuredSlides.length === 0 && fallbackCategoryCard)
    featuredSlides.push({
      key: "category-card",
      title: fallbackCategoryCard.title,
      oldPrice: "",
      newPrice: "",
      tag: fallbackCategoryCard.tag,
      image: "",
      fallback: categoryPhoto(fallbackCategoryCard.categoryId),
      productId: null,
      categoryId: fallbackCategoryCard.categoryId,
    });

  const dealText =
    banner.dealText || `TODAY'S DEAL: Get FREE delivery on orders above ₹${freeAbove}`;

  // Header, banner and deals box are ONE block; the shown section decides its colour theme.
  const themeName: ThemeName = deals.enabled ? deals.theme : banner.enabled ? banner.theme : "blue";
  const top = TOP_THEMES[themeName];
  const bannerButtonStyle: CSSProperties = { backgroundColor: top.buttonBg, color: top.buttonText };
  const showHero = tab === "All" && banner.enabled;
  const showDeals = tab === "All" && deals.enabled && featuredSlides.length > 0;

  /** Small deal card: discount badge, clean title and a clean product photo. */
  const renderDealCard = (card: DealCard, index: number) => {
    const cat = categories.find((c) => c.id === card.categoryId);
    const cardStyle: CSSProperties = {
      background: "#ffffff",
      color: "#171717",
      boxShadow: "0 3px 10px rgba(0,0,0,0.12), 0 0 0 1px rgba(15,23,42,0.06)",
    };
    const cardClass = "flex flex-col rounded-2xl p-2 text-center";
    const body = (
      <>
        <DealTag tag={card.tag} />
        <h3 className="mt-1.5 line-clamp-2 text-[11px] font-extrabold leading-tight">
          {card.title}
        </h3>
        <div className="mt-1.5 flex flex-1 items-end justify-center">
          <ResolvedImage
            src={card.image}
            fallback={categoryPhoto(card.categoryId)}
            alt={card.title}
            className="h-16 w-full object-contain sm:h-20"
          />
        </div>
        {(card.oldPrice || card.newPrice) && (
          <div className="mt-1.5">
            <PriceChips oldPrice={card.oldPrice} newPrice={card.newPrice} />
          </div>
        )}
      </>
    );
    return cat ? (
      <Link
        key={index}
        className={cardClass}
        style={cardStyle}
        to="/category/$id"
        params={{ id: cat.id }}
      >
        {body}
      </Link>
    ) : (
      <Link key={index} className={cardClass} style={cardStyle} to="/categories">
        {body}
      </Link>
    );
  };

  return (
    <div className="home-container">
      {!storeSettings.storeOpen && (
        <div
          role="status"
          className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
        >
          We’re temporarily closed. You can browse, but orders are paused right now.
        </div>
      )}

      {/* ONE continuous block: header + banner / deals box, all in the same colour theme.
          Colour and on/off: Admin > Banners > Home page settings. */}
      <section
        className="mb-6 overflow-hidden rounded-3xl"
        style={{ background: top.bg, boxShadow: top.shadow }}
      >
        <div className="px-4 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                  style={{ background: top.logoBg, color: top.logoColor }}
                >
                  <ShoppingBag size={18} />
                </span>
                <span
                  className="truncate text-lg font-black tracking-tight"
                  style={{ color: top.text }}
                >
                  MB <span style={{ color: top.accent }}>Grocery</span>
                </span>
              </div>
              <strong
                className="mt-2.5 block text-2xl font-black leading-tight"
                style={{ color: top.text }}
              >
                {storeSettings.storeOpen ? storeSettings.etaText : "Temporarily closed"}
              </strong>
              <span
                className="mt-0.5 flex items-center gap-1 text-xs font-semibold"
                style={{ color: top.sub }}
              >
                <MapPin size={13} className="shrink-0" />
                <span className="truncate">{location}</span>
                <ChevronDown size={13} className="shrink-0" />
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                to="/cart"
                aria-label="Cart"
                className="relative hidden h-10 w-10 place-items-center rounded-full md:grid"
                style={{ background: top.iconBg, color: top.iconColor }}
              >
                <ShoppingBag size={19} />
                {totals.count > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#FFD600] px-1 text-[10px] font-black text-[#0A1931]">
                    {totals.count}
                  </span>
                )}
              </Link>
              <Link
                to="/account"
                aria-label={user ? "Account" : "Login"}
                className="grid h-10 w-10 place-items-center rounded-full"
                style={{ background: top.iconBg, color: top.iconColor }}
              >
                <UserRound size={19} />
              </Link>
            </div>
          </div>

          <form
            role="search"
            className="mt-3.5 flex items-center gap-2 rounded-2xl px-3.5 py-3 shadow-sm ring-1 ring-black/10"
            style={{ background: top.searchBg }}
            onSubmit={(e) => {
              e.preventDefault();
              nav({ to: "/search", search: { q: query.trim() } });
            }}
          >
            <Search size={19} className="shrink-0 text-neutral-500" />
            <input
              aria-label="Search products"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search "atta, milk, bread"'
              className="w-full bg-transparent text-sm font-medium text-neutral-900 outline-none placeholder:text-neutral-500"
            />
            <Mic size={19} className="shrink-0 text-neutral-500" />
          </form>

          <nav
            aria-label="Collections"
            className="mt-3 flex items-end gap-1 overflow-x-auto"
            style={{ scrollbarWidth: "none" }}
          >
            {tabs.map(([name, Icon]) => {
              const active = tab === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(name)}
                  className="flex shrink-0 flex-col items-center gap-1 border-b-[3px] px-3.5 pb-2 pt-1 text-xs font-bold transition"
                  style={{
                    color: active ? top.text : top.sub,
                    borderColor: active ? top.text : "transparent",
                  }}
                >
                  <Icon size={20} />
                  {name}
                </button>
              );
            })}
          </nav>
        </div>

        {showHero && (
          <>
            {/* Hero banner */}
            <section className="px-3 pb-3 pt-4">
              <div
                className="overflow-hidden rounded-2xl"
                style={{ background: top.heroBg, border: top.heroBorder }}
              >
                <div className="grid grid-cols-[1.15fr_0.85fr] items-center gap-2 p-4 sm:p-6">
                  <div className="min-w-0">
                    <h1
                      className="text-xl font-black leading-tight sm:text-3xl"
                      style={{ color: top.text }}
                    >
                      {banner.heading}
                    </h1>
                    <p
                      className="mt-1.5 text-xs font-medium sm:text-sm"
                      style={{ color: top.sub }}
                    >
                      {banner.subtitle}
                    </p>
                    {bannerCategoryId ? (
                      <Link
                        to="/category/$id"
                        params={{ id: bannerCategoryId }}
                        className={bannerButtonClass}
                        style={bannerButtonStyle}
                      >
                        {banner.buttonText} <ArrowRight size={14} />
                      </Link>
                    ) : (
                      <Link
                        to="/categories"
                        className={bannerButtonClass}
                        style={bannerButtonStyle}
                      >
                        {banner.buttonText} <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                  <div className="flex justify-center">
                    <ResolvedImage
                      src={banner.image}
                      fallback={defaultBannerImage}
                      alt={banner.heading}
                      className="max-h-40 w-full object-contain drop-shadow-xl sm:max-h-56"
                    />
                  </div>
                </div>
              </div>
            </section>
            {banner.showDeal && (
              <div className="bg-[#dfe3ff] px-3 py-2 text-center text-[11px] font-extrabold tracking-wide text-[#2a2f6b] sm:text-xs">
                {dealText}
              </div>
            )}
          </>
        )}

        {showDeals && (
          <div className="px-3 pb-4 pt-4">
            <div className="mx-auto mb-3 flex max-w-[360px] flex-col items-center text-center">
              {deals.label && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em]"
                  style={{ background: top.pillBg, color: top.pillText }}
                >
                  <Sparkles size={11} style={{ color: "#56D62B" }} />
                  {deals.label}
                </span>
              )}
              {deals.heading && (
                <h2
                  className="mt-1.5 text-xl font-black uppercase leading-tight tracking-tight sm:text-2xl"
                  style={{ color: top.text }}
                >
                  {deals.heading}
                </h2>
              )}
              {deals.subtitle && (
                <p className="mt-0.5 text-[11px] font-bold" style={{ color: top.sub }}>
                  {deals.subtitle}
                </p>
              )}
              {deals.badge && (
                <span
                  className="mt-2 inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wider shadow-sm"
                  style={{ background: top.pillBg, color: top.pillText }}
                >
                  {deals.badge}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 grid-rows-2 gap-2.5">
              <FeaturedDealSlider slides={featuredSlides} label={deals.featuredLabel} />
              {smallCards.map((card, i) => renderDealCard(card, i + 1))}
            </div>
          </div>
        )}

        {!showHero && !showDeals && <div className="h-3" />}
      </section>

      {tab === "All" ? (
        <section className="home-section">
          <div className="section-heading">
            <h2>
              Bestsellers <span className="heading-note">The neighbourhood’s favourites</span>
            </h2>
            <Link to="/categories">
              View all <ChevronRight size={16} />
            </Link>
          </div>
          <div className="bestseller-grid" style={bs.grid}>
            {bestsellerCats.map((c) => {
              // Exact remaining count: active products in this category beyond the 4 shown.
              const totalActive = products.filter(
                (p) => p.active && p.category_id === c.id,
              ).length;
              const remaining = totalActive - 4;
             const rawDbCollage = (c as Category & { collage_images?: unknown }).collage_images;
              const dbCollage = Array.isArray(rawDbCollage)
                ? rawDbCollage.filter(
                    (x): x is string => typeof x === "string" && x.trim().length > 0,
                  )
                : [];
              const customCollage =
                dbCollage.length > 0 ? dbCollage : (categoryCollages[c.id] ?? []);
              const pictures = collagePictures(
                c,
                products,
                customCollage,
                resolveCategoryIconPicture(c, categoryIcons, products, FALLBACK_IMAGE),
              );
              return (
                <Link
                  key={c.id}
                  className="bestseller"
                  style={bs.card}
                  to="/category/$id"
                  params={{ id: c.id }}
                >
                  <div className="bestseller-collage" style={bs.collage}>
                    <div style={bs.innerGrid}>
                      {pictures.map((item, j) => (
                        <div key={j} style={bs.cell}>
                          {item.src && (
                            <ResolvedImage
                              src={item.src}
                              fallback={FALLBACK_IMAGE}
                              alt={`${c.name} selection`}
                              loading="lazy"
                              style={{
                                ...bs.img,
                                objectFit: item.fit === "product" ? "contain" : "cover",
                                padding: item.fit === "product" ? 2 : 0,
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                    {remaining > 0 && <span style={bs.pill}>+{remaining} more</span>}
                  </div>
                  <strong style={remaining > 0 ? bs.titleAfterPill : bs.title}>{c.name}</strong>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="collection-intro">
          <span>THE {tab.toUpperCase()} EDIT</span>
          <h1>{tab === "Winter" ? "Cosy days, stocked up." : `${tab} essentials`}</h1>
          <p>Little things for your everyday.</p>
        </div>
      )}

      {sections
        .filter((s) => !collection || s === collection)
        .map((section) => (
          <section className="home-section" key={section}>
            <div className="section-heading">
              <h2>{section}</h2>
              <Link to="/categories">
                View all <ChevronRight size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6 lg:grid-cols-8">
              {categories
                .filter((c) => c.section === section && c.visible)
                .map((c) => (
                  <CategoryTile category={c} key={c.id} />
                ))}
            </div>
          </section>
        ))}

      <section className="home-section">
        <div className="section-heading">
          <h2>
            Daily essentials <span className="heading-note">For your everyday basket</span>
          </h2>
          <Link to="/search" search={{ q: "" }}>
            See all <ChevronRight size={16} />
          </Link>
        </div>
        <div className="product-row" style={productRowStyles.row}>
          {products
            .filter((p) => p.featured && p.active)
            .slice(0, 12)
            .map((p) => (
              <div key={p.id} style={productRowStyles.item}>
                <ProductCard product={p} />
              </div>
            ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <h2>Stores in spotlight</h2>
          <span className="heading-note">A little something for every day</span>
        </div>
        <div className="spotlight-grid">
          {[
            ["Winter Store", "Cosy up to the season", "tea", 11],
            ["Travel essentials", "Ready, set, explore", "body", 16],
            ["Hobby corner", "Make time for your thing", "stationery", 27],
            ["Sports store", "Keep your energy up", "drinks", 10],
          ].map(([name, copy, id, idx], i) => {
            const category = categories.find((c) => c.id === String(id) || c.slug === String(id));
            if (!category) return null;
            return (
              <Link
                key={name}
                className={`spotlight spotlight-${i}`}
                to="/category/$id"
                params={{ id: category.id }}
              >
                <span>
                  <h3>{name}</h3>
                  <small>{copy}</small>
                  <ArrowUpRight size={22} />
                </span>
                <img
                  src={productImages[Number(idx)] ?? FALLBACK_IMAGE}
                  alt={String(name)}
                  loading="lazy"
                  onError={(e) => handleImgError(e)}
                />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="closing-note">
        <span>Less errands.</span> More living.
        <Leaf size={38} />
      </div>
    </div>
  );
}