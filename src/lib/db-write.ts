import { toast } from "sonner";

type Result = { data: unknown[] | null; error: { message: string } | null };

/** Query ke end mein .select() lagana zaroori hai. */
export async function mustWrite(query: PromiseLike<Result>, what: string) {
  const { data, error } = await query;
  if (error || !data?.length) {
    toast.error(`${what} failed: ${error?.message ?? "0 rows badli (permission/RLS check karo)"}`);
    return false;
  }
  return true;
}