import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin.server";

const BUCKET = "product-images";
const Token = z.string().min(20);
const EditableTable = z.enum(["products", "categories", "banners"]);
const AnyTable = z.enum(["products", "categories", "banners", "orders"]);

export const adminCheck = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token }))
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    return { ok: true };
  });

export const adminList = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token, table: AnyTable }))
  .handler(async ({ data }) => {
    const admin = await requireAdmin(data.token);
    const order =
      data.table === "orders" || data.table === "products"
        ? { column: "created_at", ascending: false }
        : { column: "sort_order", ascending: true };
    const { data: rows, error } = await admin
      .from(data.table)
      .select("*")
      .order(order.column, { ascending: order.ascending });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const adminSave = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ token: Token, table: EditableTable, row: z.record(z.string(), z.any()) }),
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin(data.token);
    const row: Record<string, unknown> = { ...data.row };
    // Bracket notation: ts(4111) (noPropertyAccessFromIndexSignature) fix
    if (!row["id"]) delete row["id"]; // naya record: DB id banayega
    delete row["created_at"];
    const { error } = await admin.from(data.table).upsert(row);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDelete = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token, table: EditableTable, id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const admin = await requireAdmin(data.token);
    const { error } = await admin.from(data.table).delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: Token,
      id: z.string().uuid(),
      status: z.enum(["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"]),
    }),
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin(data.token);
    const { error } = await admin.from("orders").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Browser seedha Supabase Storage par upload karta hai (signed URL se) —
// isse server function ko badi file body nahi leni padti.
export const createUpload = createServerFn({ method: "POST" })
  .inputValidator(z.object({ token: Token, filename: z.string().min(1).max(200) }))
  .handler(async ({ data }) => {
    const admin = await requireAdmin(data.token);
    const ext = (data.filename.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${Date.now()}-${crypto.randomUUID()}.${ext || "jpg"}`;
    const { data: signed, error } = await admin.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !signed) throw new Error(error?.message ?? "Upload URL nahi ban saka");
    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(path);
    return { path, token: signed.token, publicUrl: pub.publicUrl, bucket: BUCKET };
  });