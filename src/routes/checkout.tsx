import { createFileRoute } from "@tanstack/react-router";
import { CartPage } from "@/components/grocery/cart-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/checkout")({
  head: () => pageHead("Checkout", "Secure grocery checkout with cash on delivery in Indore."),
  component: () => <CartPage checkout />,
});
