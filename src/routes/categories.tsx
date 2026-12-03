import { createFileRoute } from "@tanstack/react-router";
import { Categories } from "@/components/grocery/catalog-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/categories")({
  head: () =>
    pageHead("Shop by category", "Explore grocery, snacks, beauty and home essentials in Indore."),
  component: () => <Categories />,
});
