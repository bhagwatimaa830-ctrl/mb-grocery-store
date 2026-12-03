import { createFileRoute } from "@tanstack/react-router";
import { Catalog } from "@/components/grocery/catalog-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/brand/$name")({
  head: ({ params }) => pageHead(params.name, "Shop your favourite brand at MB Grocery in Indore."),
  component: Page,
});
function Page() {
  const { name } = Route.useParams();
  return <Catalog key={name} brand={name} />;
}
