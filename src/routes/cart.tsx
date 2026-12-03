import { createFileRoute } from "@tanstack/react-router";
import { CartPage } from "@/components/grocery/cart-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/cart")({
  head: () => pageHead("Your basket", "Review your MB Grocery basket and everyday essentials."),
  component: () => <CartPage />,
});
