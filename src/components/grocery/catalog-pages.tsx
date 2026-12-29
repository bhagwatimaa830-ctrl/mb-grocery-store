import { useState } from "react";
import { ProductGallery } from "./product-gallery";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Search,
  Share2,
  SlidersHorizontal,
  Heart,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useStore } from "./store";
import { ProductCard, QuantityControl } from "./product-card";
import { CategoryTile, productPicture } from "./home";
import { ResolvedImage } from "./resolved-image";
import { useCategoryIcons } from "./category-icons";
import { money, productImages, type Category, type Product } from "@/data/catalogData";
import { supabase } from "@/integrations/supabase/client";

export function Categories() {
  const { categories } = useStore();
  const sections = [...new Set(categories.filter((c) => c.visible).map((c) => c.section))];
  return (
    <div className="page-container">
      <h1 className="page-title">Shop by category</h1>
      <p className="page-subtitle">Your everyday essentials, all in one place.</p>
      {sections.map((s) => (
        <section className="home-section" key={s}>
          <div className="section-heading">
            <h2>{s}</h2>
          </div>
          <div className="category-grid">
            {categories
              .filter((c) => c.section === s && c.visible)
              .map((c) => (
                <CategoryTile category={c} key={c.id} />
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Thumbnail for a sidebar entry: a matching product's image when one exists
 * ("All" uses the category's first product), otherwise the category image.
 */
function subcategoryThumb(subcategory: string, category: Category, products: Product[]): string {
  const inCategory = products.filter((p) => p.active && p.category_id === category.id);
  const match =
    subcategory === "All" ? inCategory[0] : inCategory.find((p) => p.subcategory === subcategory);
  return match ? productPicture(match) : (productImages[category.image_index] ?? "");
}

export function Catalog({
  categoryId,
  query = "",
  brand = "",
}: {
  categoryId?: string;
  query?: string;
  brand?: string;
}) {
  const { categories, products } = useStore();
  const icons = useCategoryIcons();
  const category = categories.find((c) => c.id === categoryId);
  const [sub, setSub] = useState("All");
  const [sort, setSort] = useState("featured");
  const [price, setPrice] = useState("all");
  const [veg, setVeg] = useState(false);
  const [pack, setPack] = useState("all");
  const [filters, setFilters] = useState(false);
  const [search, setSearch] = useState(query);
  const [recent, setRecent] = useState<string[]>([]);
  let result = products.filter(
    (p) =>
      p.active &&
      (!categoryId || p.category_id === categoryId) &&
      (!brand || p.brand === brand) &&
      (sub === "All" || p.subcategory === sub) &&
      (!veg || p.is_veg) &&
      (!search ||
        [
          p.name,
          p.brand,
          p.subcategory,
          categories.find((c) => c.id === p.category_id)?.name,
          p.tag,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (price === "all" || (p.variants[0]?.price ?? 0) <= Number(price)) &&
      (pack === "all" || p.variants.some((v) => v.pack_size.includes(pack))),
  );
  result = [...result].sort((a, b) =>
    sort === "low"
      ? (a.variants[0]?.price ?? 0) - (b.variants[0]?.price ?? 0)
      : sort === "high"
        ? (b.variants[0]?.price ?? 0) - (a.variants[0]?.price ?? 0)
        : sort === "name"
          ? a.name.localeCompare(b.name)
          : Number(b.featured) - Number(a.featured),
  );
  return (
    <div className="page-container">
      <div className="flex justify-between items-center">
        <div className="flex gap-3 items-center">
          <Button asChild size="icon" variant="ghost">
            <Link aria-label="Back home" to="/">
              <ArrowLeft />
            </Link>
          </Button>
          <h1 className="page-title mb-0">{category?.name ?? (brand || "Find your favourites")}</h1>
        </div>
        <Button
          aria-label="Share collection"
          size="icon"
          variant="ghost"
          onClick={() => {
            navigator.clipboard
              .writeText(window.location.href)
              .then(() => toast.success("Link copied"));
          }}
        >
          <Share2 />
        </Button>
      </div>
      {!categoryId && (
        <form
          className="search-box mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (search) setRecent((r) => [search, ...r.filter((s) => s !== search)].slice(0, 5));
          }}
        >
          <Search size={19} />
          <input
            aria-label="Search catalog"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for products, brands and more"
          />
          {search && (
            <Button variant="ghost" type="button" onClick={() => setSearch("")}>
              Clear
            </Button>
          )}
        </form>
      )}
      {recent.length > 0 && !search && (
        <div className="filter-bar">
          {recent.map((r) => (
            <Button variant="outline" onClick={() => setSearch(r)} key={r}>
              {r}
            </Button>
          ))}
        </div>
      )}
      <div className="filter-bar">
        <Button variant={filters ? "default" : "outline"} onClick={() => setFilters(!filters)}>
          <SlidersHorizontal />
          Filters
        </Button>
        <select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="featured">Sort: Featured</option>
          <option value="low">Price: Low to high</option>
          <option value="high">Price: High to low</option>
          <option value="name">Name: A to Z</option>
        </select>
        <select
          aria-label="Filter by price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        >
          <option value="all">Price: All</option>
          <option value="100">Under ₹100</option>
          <option value="250">Under ₹250</option>
          <option value="500">Under ₹500</option>
        </select>
        <select aria-label="Filter quantity" value={pack} onChange={(e) => setPack(e.target.value)}>
          <option value="all">Quantity: All</option>
          <option value="1 kg">1 kg</option>
          <option value="5 kg">5 kg</option>
          <option value="g">Grams</option>
          <option value="litre">Litres</option>
        </select>
        {filters && (
          <label className="text-xs flex gap-2 items-center">
            <input type="checkbox" checked={veg} onChange={(e) => setVeg(e.target.checked)} />
            Vegetarian only
          </label>
        )}
        <span className="text-xs text-muted-foreground ml-auto">{result.length} products</span>
      </div>
      <div className={category ? "catalog-layout" : ""}>
        {category && (
          <aside className="subcategory-sidebar">
            {["All", ...category.subcategories].map((s) => (
              <Button
                key={s}
                variant="ghost"
                className={sub === s ? "active" : ""}
                onClick={() => setSub(s)}
              >
                <ResolvedImage
                  src={
                    icons[category.id]?.subs[s] ??
                    (s === "All" ? (icons[category.id]?.image ?? "") : "")
                  }
                  fallback={subcategoryThumb(s, category, products)}
                  alt=""
                  loading="lazy"
                />
                {s}
              </Button>
            ))}
          </aside>
        )}
        <div className="catalog-products">
          {result.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
          {result.length === 0 && (
            <div className="empty-state">
              <Search />
              <h2>No products found</h2>
              <p>Try a different search or check back for new arrivals.</p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setSub("All");
                  setPrice("all");
                  setVeg(false);
                  setPack("all");
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ProductDetails({ id }: { id: string }) {
  const { products, settings, user } = useStore();
  const p = products.find((p) => p.id === id);
  const [selected, setSelected] = useState("");
  const [saved, setSaved] = useState(false);
  if (!p)
    return (
      <div className="empty-state">
        <h1>Product not found</h1>
        <Button asChild>
          <Link to="/">Back to shop</Link>
        </Button>
      </div>
    );
  const v = p.variants.find((v) => v.id === selected) ?? p.variants[0];
  if (!v) return null;
  // Main image first, then the extra photos (the catalog already signs/resolves storage paths).
  const galleryImages = [
    p.image_url || (productImages[p.image_index] ?? ""),
    ...(p.gallery_images ?? []),
  ];
  const wishlist = async () => {
    if (!user) {
      toast.info("Sign in to save your favourites");
      return;
    }
    const { error } = saved
      ? await supabase.from("wishlists").delete().eq("user_id", user.id).eq("product_id", p.id)
      : await supabase.from("wishlists").upsert({ user_id: user.id, product_id: p.id });
    if (error) toast.error(error.message);
    else {
      setSaved(!saved);
      toast.success(saved ? "Removed from favourites" : "Saved to favourites");
    }
  };
  return (
    <div className="page-container">
      <div className="flex justify-between">
        <Button asChild size="icon" variant="ghost">
          <Link aria-label="Back to category" to="/category/$id" params={{ id: p.category_id }}>
            <ArrowLeft />
          </Link>
        </Button>
        <div className="flex gap-2">
          <Button aria-label="Save to wishlist" onClick={wishlist} size="icon" variant="ghost">
            <Heart className={saved ? "text-primary fill-primary" : ""} />
          </Button>
          <Button asChild size="icon" variant="ghost">
            <Link aria-label="Search" to="/search" search={{ q: "" }}>
              <Search />
            </Link>
          </Button>
          <Button
            aria-label="Share product"
            size="icon"
            variant="ghost"
            onClick={() =>
              navigator.clipboard
                .writeText(window.location.href)
                .then(() => toast.success("Product link copied"))
            }
          >
            <Share2 />
          </Button>
        </div>
      </div>
      <div className="detail-layout">
        <ProductGallery
          images={galleryImages}
          name={p.name}
          veg={p.is_veg}
        />
        <div className="detail-info">
          <span className="eta">{settings.eta} MINS</span>
          <h1>{p.name}</h1>
          {p.brand && (
            <Link className="detail-brand" to="/brand/$name" params={{ name: p.brand }}>
              Explore {p.brand} <ChevronRight size={16} />
            </Link>
          )}
          <div className="detail-price">
            {money(v.price)}
            {v.mrp > v.price && <del>{money(v.mrp)}</del>}
          </div>
          <p>Inclusive of all taxes · {v.pack_size}</p>
          <div className="variant-list">
            {p.variants.map((variant) => (
              <Button
                key={variant.id}
                variant="outline"
                className={v.id === variant.id ? "active" : ""}
                onClick={() => setSelected(variant.id)}
              >
                <strong>{variant.pack_size}</strong>
                <span>{money(variant.price)}</span>
              </Button>
            ))}
          </div>
          <div className="spec-grid">
            {Object.entries(p.specifications)
              .slice(0, 3)
              .map(([k, val]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{val}</strong>
                </div>
              ))}
          </div>
          <div className="policy-row">
            <ShieldCheck size={18} />
            {settings.replacement_policy}
          </div>
          {p.is_demo && (
            <div className="notice">
              Sample catalog product. Price and availability will be confirmed before the store
              opens for orders.
            </div>
          )}
          <div className="detail-purchase">
            <div>
              <strong>
                {v.pack_size} · {money(v.price)}
              </strong>
              <small>Inclusive of all taxes</small>
            </div>
            <QuantityControl product={p} variant={v} />
          </div>
        </div>
      </div>
      <section className="detail-description">
        <h2>Product details</h2>
        <p>{p.description}</p>
        <p>SKU: {v.sku}</p>
      </section>
      <section className="home-section">
        <div className="section-heading">
          <h2>You might also like</h2>
        </div>
        <div className="featured-grid">
          {products
            .filter((other) => other.id !== p.id && other.active)
            .sort(
              (a, b) =>
                Number(b.category_id === p.category_id) - Number(a.category_id === p.category_id),
            )
            .slice(0, 6)
            .map((other) => (
              <ProductCard key={other.id} product={other} />
            ))}
        </div>
      </section>
    </div>
  );
}