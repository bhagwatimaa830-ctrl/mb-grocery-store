import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/grocery/admin-page";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/admin/")({
  head: () =>
    pageHead(
      "Store management",
      "Authorized MB Grocery store administration for products, banners, coupons and orders.",
    ),
  component: AdminPage,
});
