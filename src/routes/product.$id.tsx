import { createFileRoute } from "@tanstack/react-router";
import { ProductDetails } from "@/components/grocery/catalog-pages";
import { catalogQuery } from "@/lib/catalog-query";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/product/$id")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: ({ loaderData, params }) =>
    pageHead(
      loaderData?.products.find((p) => p.id === params.id)?.name ?? "Product details",
      "View pack sizes, prices and product information at MB Grocery.",
    ),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <ProductDetails key={id} id={id} />;
}
