import { createFileRoute } from "@tanstack/react-router";
import { ResetPassword } from "@/components/grocery/account-pages";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Reset password", "Manage your MB Grocery account and grocery orders securely."),
  component: () => <ResetPassword />,
});
