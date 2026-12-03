import { createFileRoute } from "@tanstack/react-router";
import { AccountPage } from "@/components/grocery/account-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/account")({
  head: () =>
    pageHead("Your account", "Manage your MB Grocery account and grocery orders securely."),
  component: () => <AccountPage />,
});
