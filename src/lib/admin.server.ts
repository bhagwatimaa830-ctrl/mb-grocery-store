import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | undefined;

// Lazy: key missing ho to import time par app crash nahi hoga,
// sirf admin action par saaf error milega.
export function getAdminClient(): SupabaseClient {
  if (client) return client;

  // process.env index signature hai, isliye bracket notation (ts(4111) fix)
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY set nahi hai. Project root ki .env me add karein aur `npm run dev` restart karein.",
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

// Har admin server function sabse pehle isse call kare.
export async function requireAdmin(token: string): Promise<SupabaseClient> {
  const admin = getAdminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new Error("Login expire ho gaya. Dobara sign in karein.");

  const { data: role } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (!role) throw new Error("Aapke paas admin access nahi hai.");
  return admin;
}