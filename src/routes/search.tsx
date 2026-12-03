import { createFileRoute } from "@tanstack/react-router";
import { Catalog } from "@/components/grocery/catalog-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () =>
    pageHead("Search groceries", "Find products, brands and everyday essentials at MB Grocery."),
  component: Page,
});
function Page() {
  const { q } = Route.useSearch();
  return <Catalog key={q ?? ""} query={q ?? ""} />;
}
