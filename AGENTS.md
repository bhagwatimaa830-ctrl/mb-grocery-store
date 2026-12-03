<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Grocery architecture
- Use TanStack file routes and the shared GroceryProvider for the customer shell, catalog and variant-keyed cart so every shopping surface shares identical records.
- Use src/data/catalogData.ts as initial catalog configuration; Cloud tables are the persistent source of truth and customer views read through the shared catalog query.
- Keep confirmed checkout in an atomic database function with authenticated caller, authoritative stock/prices and server-side address validation; sample products must never create orders.
- Assign admin roles only through protected user_roles; all administrative writes use database role policies, never client credentials or metadata.
- Store uploaded product media in the private product-images bucket, persist storage paths, and resolve signed display URLs in the public catalog function; workspace policy blocks public buckets.
- Coupons are admin-readable only; shoppers check one code through the validate_coupon database function, so the coupon list is never exposed.
- Product photo files are admin-only in storage; getCatalog signs display URLs with the server admin client, so anonymous storage reads stay closed.
- Homepage hero and offer tiles come from the banners table through getCatalog; admins edit them in the Banners tab, so homepage copy is never hard-coded again.
- IDs are mixed on purpose: products, categories and variants use text IDs, store_settings uses integer 1, and orders/banners/addresses use UUIDs; validate route params before querying a UUID column.
- Do not add @tanstack/react-router-ssr-query: the current release needs a newer query-core export and breaks every page.
