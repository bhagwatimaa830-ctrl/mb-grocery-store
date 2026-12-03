import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/components/grocery/account-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/order/$id")({
  head: () =>
    pageHead("Track your order", "View your grocery order, delivery timeline and receipt."),
  component: Page,
});
function Page() {
  const { id } = Route.useParams();
  return <OrdersPage id={id} />;
}
