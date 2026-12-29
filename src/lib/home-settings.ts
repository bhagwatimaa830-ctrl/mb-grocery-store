/**
 * Home page settings saved in Supabase (table `home_settings`, row id = 1), so every customer
 * sees the same banner and deal box. Pure TypeScript: used by the server (catalog.functions.ts)
 * and by the admin panel. Older saved rows without the newer fields still load (defaults fill in).
 */
export const MAX_DEAL_CARDS = 5;

export const THEMES = ["yellow", "red", "blue", "green", "white"] as const;
export type ThemeName = (typeof THEMES)[number];
export const THEME_LABELS: Record<ThemeName, string> = {
  yellow: "Yellow",
  red: "Red",
  blue: "Blue",
  green: "Green",
  white: "White",
};
/** Flat colour used for the colour buttons in the admin panel. */
export const THEME_SWATCH: Record<ThemeName, string> = {
  yellow: "#FFD600",
  red: "#B3121F",
  blue: "#1c4fb8",
  green: "#12803f",
  white: "#FFFFFF",
};

export type HeroBanner = {
  /** Show / hide the whole hero banner (and the strip under it). */
  enabled: boolean;
  theme: ThemeName;
  heading: string;
  subtitle: string;
  buttonText: string;
  /** Category the button opens ("" = all categories). */
  categoryId: string;
  /** Banner photo (URL or `storage:` ref). "" = a product photo is used. */
  image: string;
  showDeal: boolean;
  /** Text of the strip under the banner ("" = automatic free-delivery text). */
  dealText: string;
};

export type DealCard = {
  title: string;
  oldPrice: string;
  newPrice: string;
  /** Discount tag, e.g. "Up to 75% OFF". */
  tag: string;
  image: string;
  categoryId: string;
};

export type DealsBox = {
  /** Show / hide the whole promo (deals) box. */
  enabled: boolean;
  theme: ThemeName;
  /** Small pill above the heading, e.g. "WELCOME". */
  label: string;
  heading: string;
  subtitle: string;
  /** Offer pill, e.g. "FREE DELIVERY ABOVE ₹199". */
  badge: string;
  /** Small caption on the tall first card, e.g. "BACHAT DEALS". */
  featuredLabel: string;
  /** First card = tall featured card, the rest = small cards. Empty = categories are shown. */
  cards: DealCard[];
};

export type HomeSettings = { banner: HeroBanner; deals: DealsBox };

export const DEFAULT_HOME_SETTINGS: HomeSettings = {
  banner: {
    enabled: true,
    theme: "blue",
    heading: "Fresh groceries, delivered in minutes",
    subtitle: "Atta, dal, dairy, snacks and more from your neighbourhood store.",
    buttonText: "Shop now",
    categoryId: "",
    image: "",
    showDeal: true,
    dealText: "",
  },
  deals: {
    enabled: true,
    theme: "yellow",
    label: "WELCOME",
    heading: "BHAGWATI KIRANA",
    subtitle: "Rozana ki zaroorat ka har saman, seedha aapke ghar",
    badge: "FREE DELIVERY ABOVE ₹199",
    featuredLabel: "BACHAT DEALS",
    cards: [],
  },
};

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const obj = (v: unknown): Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const theme = (v: unknown, fallback: ThemeName): ThemeName =>
  THEMES.find((t) => t === v) ?? fallback;

/** Turns anything read from the database into complete, valid settings. */
export function sanitizeHomeSettings(raw: unknown): HomeSettings {
  const root = obj(raw);
  const b = obj(root["banner"]);
  const d = obj(root["deals"]);
  const def = DEFAULT_HOME_SETTINGS;

  const cards: DealCard[] = [];
  if (Array.isArray(d["cards"])) {
    for (const item of d["cards"].slice(0, MAX_DEAL_CARDS)) {
      const c = obj(item);
      const card: DealCard = {
        title: text(c["title"]),
        oldPrice: text(c["oldPrice"]),
        newPrice: text(c["newPrice"]),
        tag: text(c["tag"]),
        image: text(c["image"]),
        categoryId: text(c["categoryId"]),
      };
      if (card.title || card.image || card.categoryId) cards.push(card);
    }
  }

  return {
    banner: {
      enabled: b["enabled"] !== false,
      theme: theme(b["theme"], def.banner.theme),
      heading: text(b["heading"]) || def.banner.heading,
      subtitle: text(b["subtitle"]) || def.banner.subtitle,
      buttonText: text(b["buttonText"]) || def.banner.buttonText,
      categoryId: text(b["categoryId"]),
      image: text(b["image"]),
      showDeal: b["showDeal"] !== false,
      dealText: text(b["dealText"]),
    },
    deals: {
      enabled: d["enabled"] !== false,
      theme: theme(d["theme"], def.deals.theme),
      label: "label" in d ? text(d["label"]) : def.deals.label,
      heading: "heading" in d ? text(d["heading"]) : def.deals.heading,
      subtitle: "subtitle" in d ? text(d["subtitle"]) : def.deals.subtitle,
      badge: "badge" in d ? text(d["badge"]) : def.deals.badge,
      featuredLabel:
        "featuredLabel" in d ? text(d["featuredLabel"]) : def.deals.featuredLabel,
      cards,
    },
  };
}