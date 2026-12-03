import { createFileRoute } from "@tanstack/react-router";
import { Catalog } from "@/components/grocery/catalog-pages";
import { catalogQuery } from "@/lib/catalog-query";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/category/$id")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: ({ loaderData, params }) =>
    pageHead(
      loaderData?.categories.find((c) => c.id === params.id)?.name ?? "Grocery collection",
      "Shop fresh groceries and kitchen essentials at MB Grocery in Indore.",
    ),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <Catalog key={id} categoryId={id} />;
}
