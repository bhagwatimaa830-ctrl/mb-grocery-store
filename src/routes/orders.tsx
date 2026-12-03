import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/components/grocery/account-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/orders")({
  head: () =>
    pageHead("Your orders", "Manage your MB Grocery account and grocery orders securely."),
  component: () => <OrdersPage />,
});
