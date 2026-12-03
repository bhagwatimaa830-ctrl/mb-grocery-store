import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isMissingRelationError } from "./supabase-errors";

function optionalRows<T>(
  relation: string,
  result: {
    data: T[] | null;
    error: { code?: string; message?: string; status?: number } | null;
  },
) {
  if (!result.error) return result.data ?? [];
  if (isMissingRelationError(result.error, relation)) {
    console.warn(`${relation} table is unavailable; returning no ${relation} records.`);
    return [];
  }
  throw result.error;
}

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) {
      if (isMissingRelationError(roleError, "user_roles")) {
        console.warn("Admin role table is unavailable; denying admin access.");
        throw new Error("Access restricted to authorized store administrators");
      }
      throw roleError;
    }
    if (admin?.role !== "admin")
      throw new Error("Access restricted to authorized store administrators");

    const [orders, customers, coupons, inventory] = await Promise.all([
      context.supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      context.supabase.from("profiles").select("*").limit(500),
      context.supabase.from("coupons").select("*").order("code").limit(100),
      context.supabase
        .from("inventory_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    return {
      orders: optionalRows("orders", orders),
      customers: optionalRows("profiles", customers),
      coupons: optionalRows("coupons", coupons),
      inventory: optionalRows("inventory_history", inventory),
    };
  });
