import { Fragment, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowRight,
  Grid2X2,
  Snowflake,
  Headphones,
  Sparkles,
  Gift,
  Armchair,
  Leaf,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "./store";
import { ProductCard } from "./product-card";
import { productImages, type Category } from "@/data/catalogData";
import hero from "@/assets/fresh-groceries.jpg";
export function CategoryTile({ category }: { category: Category }) {
  return (
    <Link to="/category/$id" params={{ id: category.id }} className="category-tile">
      <div className="category-picture">
        <img
          src={productImages[category.image_index]}
          alt={category.name}
          loading="lazy"
          width="384"
          height="384"
        />
      </div>
      <span>{category.name}</span>
    </Link>
  );
}
export function Home() {
  const { products, categories, banners } = useStore();
  const heroBanner = banners.find((b) => b.placement === "hero" && b.active);
  const heroLines = (heroBanner?.title ?? "").split("\n");
  const offers = banners.filter((b) => b.placement === "offer" && b.active);
  const [tab, setTab] = useState("All");
  const tabs = [
    ["All", Grid2X2],
    ["Winter", Snowflake],
    ["Electronics", Headphones],
    ["Beauty", Sparkles],
    ["Gifting", Gift],
    ["Decor", Armchair],
  ] as const;
  const sections = [...new Set(categories.filter((c) => c.visible).map((c) => c.section))];
  const bestsellerIds = ["vegetables", "oil", "dairy", "bakery", "chips", "atta"];
  const counts = [194, 141, 13, 166, 401, 40];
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
  return (
    <div className="home-container">
      <nav className="collection-tabs">
        {tabs.map(([name, Icon]) => (
          <Button
            variant="ghost"
            className={tab === name ? "collection-tab active" : "collection-tab"}
            key={name}
            onClick={() => setTab(name)}
          >
            <Icon size={18} />
            {name}
            {name === "Winter" && <span className="new-tag">NEW</span>}
          </Button>
        ))}
        <span className="local-note">
          <MapLeaf />
          Your local favourites, all in one place
        </span>
      </nav>
      {tab === "All" ? (
        <>
          {heroBanner && (
            <section className="fresh-hero">
              <img
                src={heroBanner.image_url ?? hero}
                alt={
                  heroBanner.image_url
                    ? heroLines.join(" ")
                    : "Fresh vegetables, bread and milk in a yellow grocery bag"
                }
                width="1536"
                height="640"
                fetchPriority="high"
              />
              <div className="hero-copy">
                {heroBanner.eyebrow && (
                  <span className="hero-eyebrow">
                    <Leaf size={15} /> {heroBanner.eyebrow}
                  </span>
                )}
                <h1>
                  {heroLines.map((line, i) => (
                    <Fragment key={i}>
                      {i > 0 && <br />}
                      {i > 0 && i === heroLines.length - 1 ? <span>{line}</span> : line}
                    </Fragment>
                  ))}
                </h1>
                {heroBanner.subtitle && (
                  <p>
                    {heroBanner.subtitle.split("\n").map((line, i) => (
                      <Fragment key={i}>
                        {i > 0 && <br />}
                        {line}
                      </Fragment>
                    ))}
                  </p>
                )}
                <Button asChild variant="hero">
                  {heroBanner.category_id ? (
                    <Link to="/category/$id" params={{ id: heroBanner.category_id }}>
                      {heroBanner.action_label} <ArrowRight />
                    </Link>
                  ) : (
                    <Link to="/categories">
                      {heroBanner.action_label} <ArrowRight />
                    </Link>
                  )}
                </Button>
              </div>
              <span className="hero-stamp">
                <Leaf />
                <strong>
                  FRESH
                  <br />
                  EVERY DAY
                </strong>
              </span>
            </section>
          )}
          {offers.length > 0 && (
            <div className="offer-row">
              {offers.map((offer) => {
                const pictures = offer.image_url
                  ? [offer.image_url]
                  : offer.image_indexes.length
                    ? offer.image_indexes.map((n) => productImages[n])
                    : [
                        productImages[
                          categories.find((c) => c.id === offer.category_id)?.image_index ?? 0
                        ],
                      ];
                const tone = ["yellow", "pink", "blue"].includes(offer.tone)
                  ? offer.tone
                  : "yellow";
                const content = (
                  <>
                    <div>
                      <span>{offer.eyebrow}</span>
                      <h3>{offer.title}</h3>
                      <p>{offer.subtitle}</p>
                      <span className="offer-action">
                        {offer.action_label} <ArrowRight size={14} />
                      </span>
                    </div>
                    <div className="offer-products">
                      {pictures.map((src, i) => (
                        <img key={i} src={src} alt="" />
                      ))}
                    </div>
                  </>
                );
                return offer.category_id ? (
                  <Link
                    key={offer.id}
                    to="/category/$id"
                    params={{ id: offer.category_id }}
                    className={`offer-tile offer-${tone}`}
                  >
                    {content}
                  </Link>
                ) : (
                  <Link key={offer.id} to="/categories" className={`offer-tile offer-${tone}`}>
                    {content}
                  </Link>
                );
              })}
            </div>
          )}
          <section className="home-section">
            <div className="section-heading">
              <h2>
                Bestsellers <span className="heading-note">The neighbourhood’s favourites</span>
              </h2>
              <Link to="/categories">
                View all <ChevronRight size={16} />
              </Link>
            </div>
            <div className="bestseller-grid">
              {bestsellerIds.map((id, i) => {
                const c = categories.find((c) => c.id === id || c.slug === id);
                if (!c) return null;
                const indices = [
                  c.image_index,
                  (c.image_index + 1) % 16,
                  (c.image_index + 4) % 16,
                  (c.image_index + 5) % 16,
                ];
                return (
                  <Link key={c.id} to="/category/$id" params={{ id: c.id }} className="bestseller">
                    <div className="bestseller-collage">
                      {indices.map((n, j) => (
                        <img
                          key={j}
                          src={productImages[n]}
                          alt="Grocery selection"
                          loading="lazy"
                        />
                      ))}
                      <span>+{counts[i]} more</span>
                    </div>
                    <strong>{c.name}</strong>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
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
            <div className="category-grid">
              {categories
                .filter((c) => c.section === section && c.visible)
                .map((c) => (
                  <CategoryTile key={c.id} category={c} />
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
        <div className="featured-grid">
          {products
            .filter((p) => p.featured && p.active)
            .slice(0, 6)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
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
                to="/category/$id"
                params={{ id: category.id }}
                className={`spotlight spotlight-${i}`}
              >
                <span>
                  <h3>{name}</h3>
                  <small>{copy}</small>
                  <ArrowUpRight size={22} />
                </span>
                <img src={productImages[Number(idx)]} alt={String(name)} loading="lazy" />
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
function MapLeaf() {
  return <Leaf size={13} />;
}
