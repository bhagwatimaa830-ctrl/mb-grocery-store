import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/grocery/account-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/admin/login")({
  head: () =>
    pageHead("Store team sign in", "Manage your MB Grocery account and grocery orders securely."),
  component: () => <AuthPage admin />,
});
