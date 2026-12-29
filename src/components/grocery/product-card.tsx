import { Link } from "@tanstack/react-router";
import { Clock, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money, productImages, type Product, type Variant } from "@/data/catalogData";
import { useStore } from "./store";
import { productImageUrl } from "../../lib/product-image";
export function QuantityControl({ variant, product }: { variant: Variant; product: Product }) {
  const { cart, add } = useStore();
  const q = cart[variant.id] ?? 0;
  return q ? (
    <div className="quantity-stepper">
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Remove one ${product.name}`}
        onClick={() => add(variant.id, -1)}
      >
        <Minus />
      </Button>
      <strong>{q}</strong>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Add one ${product.name}`}
        onClick={() => add(variant.id, 1)}
      >
        <Plus />
      </Button>
    </div>
  ) : (
    <Button
      variant="add"
      className="add-control"
      disabled={!product.is_demo && variant.stock === 0}
      onClick={() => add(variant.id, 1)}
    >
      {!product.is_demo && variant.stock === 0 ? "OUT" : "ADD"}
      <Plus />
    </Button>
  );
}
export function ProductCard({ product }: { product: Product }) {
  const { settings } = useStore();
  const variant = product.variants[0];
  const discount =
    variant && variant.mrp > variant.price && variant.mrp > 0
      ? Math.round((1 - variant.price / variant.mrp) * 100)
      : 0;
  // Saved image_url first, then gallery_images[0]; storage paths become public URLs.
  // The bundled sample picture is used only when the product has no real image.
  const imageSrc = productImageUrl(product);
  const sampleFallback = productImages[product.image_index] ?? "";
  return (
    <article className="product-card">
      {discount > 0 && <span className="discount-label">{discount}% OFF</span>}
      <Link to="/product/$id" params={{ id: product.id }} className="product-image">
        <img
          src={imageSrc}
          alt={product.name}
          loading="lazy"
          width="384"
          height="384"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.dataset["fallbackApplied"] === "1" || !sampleFallback) {
              img.style.visibility = "hidden";
              return;
            }
            img.dataset["fallbackApplied"] = "1";
            img.src = sampleFallback;
          }}
        />
      </Link>
      <div className="product-card-content">
        <span className="eta">
          <Clock size={11} />
          {settings.eta} MINS
        </span>
        <Link to="/product/$id" params={{ id: product.id }} className="product-name">
          {product.name}
        </Link>
        <span className="pack-size">{variant?.pack_size ?? "Pack details unavailable"}</span>
        <div className="price-row">
          <div>
            {variant ? (
              <>
                <strong>{money(variant.price)}</strong>
                {variant.mrp > variant.price && <del>{money(variant.mrp)}</del>}
              </>
            ) : (
              <strong>Price unavailable</strong>
            )}
          </div>
          {variant && <QuantityControl variant={variant} product={product} />}
        </div>
        <span className="sample-label">
          {product.is_demo
            ? "Sample product"
            : variant
              ? variant.stock > 0
                ? "In stock"
                : "Out of stock"
              : "Availability unavailable"}
        </span>
      </div>
    </article>
  );
}