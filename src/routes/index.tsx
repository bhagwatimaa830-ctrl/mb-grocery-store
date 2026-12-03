import { createFileRoute } from "@tanstack/react-router";
import { Home } from "@/components/grocery/home";
import { catalogQuery } from "@/lib/catalog-query";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQuery),
  head: () => ({
    meta: [
      { title: "MB Grocery — Fresh groceries in Indore" },
      {
        name: "description",
        content:
          "Shop daily essentials, fresh produce and kitchen favourites at Maa Bhagwati Grocery Shop, Lasudia Mori, Indore.",
      },
      { property: "og:title", content: "MB Grocery — Your daily basket, delivered fresh" },
      {
        property: "og:description",
        content: "Your neighbourhood grocery store in Lasudia Mori, Indore.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <Home />;
}
