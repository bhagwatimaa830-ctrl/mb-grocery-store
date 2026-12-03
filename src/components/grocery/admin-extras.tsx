import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Save, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { money, productImages } from "@/data/catalogData";
import { useStore } from "./store";

export const variantFields = [
  ["pack_size", "Pack size"],
  ["sku", "SKU code (optional)"],
  ["price", "Selling price (₹)"],
  ["mrp", "MRP (₹)"],
  ["stock", "Stock quantity"],
] as const;

export function newCategoryId(name: string, taken: string[]) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug && !taken.includes(slug)
    ? slug
    : `${slug || "category"}-${crypto.randomUUID().slice(0, 4)}`;
}

/** Saves a photo in the private store-photo storage and returns the path to keep on the record. */
export async function uploadPhoto(file: File): Promise<string | null> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    toast.error("Photos must be JPG, PNG or WebP");
    return null;
  }
  if (file.size > 5 * 1024 * 1024) {
    toast.error("Each photo must be under 5 MB");
    return null;
  }
  const path = crypto.randomUUID() + "." + (file.name.split(".").pop() ?? "jpg");
  const { error } = await supabase.storage.from("product-images").upload(path, file);
  if (error) {
    toast.error(error.message);
    return null;
  }
  return "storage:" + path;
}

export function PicturePicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (index: number) => void;
}) {
  return (
    <fieldset>
      <legend className="text-xs mb-2">Category picture</legend>
      <div className="grid grid-cols-7 gap-2">
        {productImages.map((src, i) => (
          <button
            type="button"
            key={i}
            aria-label={`Picture ${i + 1}`}
            aria-pressed={value === i}
            onClick={() => onChange(i)}
            className={`rounded-md border-2 p-1 bg-card ${value === i ? "border-primary" : "border-transparent"}`}
          >
            <img src={src} alt="" loading="lazy" className="w-full aspect-square object-contain" />
          </button>
        ))}
      </div>
    </fieldset>
  );
}

type BannerRow = Tables<"banners">;
type Draft = Omit<BannerRow, "id" | "created_at" | "image_indexes"> & { id: string | null };

export function BannersTab({ onChanged }: { onChanged: () => void }) {
  const { banners: shown, categories } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [uploading, setUploading] = useState(false);
  const { data: rows = [], refetch } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("banners").select("*").order("position");
      if (error) throw error;
      return data;
    },
  });
  const changed = () => {
    void refetch();
    onChanged();
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, ...values } = draft;
    const { error } = id
      ? await supabase.from("banners").update(values).eq("id", id)
      : await supabase.from("banners").insert(values);
    if (error) {
      toast.error(error.message);
      return;
    }
    setDraft(null);
    changed();
    toast.success("Banner saved");
  };
  return (
    <>
      <div className="flex justify-between items-center gap-3 mb-5">
        <p className="text-sm">
          The main banner and the offer tiles shoppers see at the top of the homepage.
        </p>
        <Button
          onClick={() =>
            setDraft({
              id: null,
              placement: "offer",
              eyebrow: "",
              title: "",
              subtitle: "",
              action_label: "Shop now",
              category_id: categories[0]?.id ?? null,
              tone: "yellow",
              image_url: null,
              position: rows.length,
              active: true,
            })
          }
        >
          <Plus />
          Add banner
        </Button>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Banner</th>
              <th>Where</th>
              <th>Opens</th>
              <th>Shown</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const picture =
                shown.find((s) => s.id === b.id)?.image_url ??
                productImages[b.image_indexes[0] ?? -1];
              return (
                <tr key={b.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      {picture && <img src={picture} alt="" />}
                      {b.title.replaceAll("\n", " ")}
                    </div>
                  </td>
                  <td>{b.placement === "hero" ? "Main banner" : "Offer tile"}</td>
                  <td>
                    {categories.find((c) => c.id === b.category_id)?.name ?? "All categories"}
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Show banner ${b.title}`}
                      checked={b.active}
                      onChange={async (e) => {
                        const { error } = await supabase
                          .from("banners")
                          .update({ active: e.target.checked })
                          .eq("id", b.id);
                        if (error) toast.error(error.message);
                        else changed();
                      }}
                    />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit banner ${b.title}`}
                      onClick={() => {
                        const { created_at: _c, image_indexes: _i, ...rest } = b;
                        setDraft(rest);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete banner ${b.title}`}
                      onClick={async () => {
                        if (!confirm("Delete this banner?")) return;
                        const { error } = await supabase.from("banners").delete().eq("id", b.id);
                        if (error) toast.error(error.message);
                        else changed();
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Dialog open={!!draft} onOpenChange={(o) => !o && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit banner" : "Add banner"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <form className="account-form" onSubmit={save}>
              <label>
                Where it appears
                <select
                  value={draft.placement}
                  onChange={(e) => setDraft({ ...draft, placement: e.target.value })}
                >
                  <option value="offer">Offer tile</option>
                  <option value="hero">Main banner (the first one shown is used)</option>
                </select>
              </label>
              <label>
                Small heading
                <Input
                  value={draft.eyebrow}
                  onChange={(e) => setDraft({ ...draft, eyebrow: e.target.value })}
                />
              </label>
              <label>
                Title
                <Textarea
                  required
                  rows={draft.placement === "hero" ? 3 : 1}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </label>
              <label>
                Description
                <Textarea
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                />
              </label>
              <label>
                Button text
                <Input
                  required
                  value={draft.action_label}
                  onChange={(e) => setDraft({ ...draft, action_label: e.target.value })}
                />
              </label>
              <label>
                Opens category
                <select
                  value={draft.category_id ?? ""}
                  onChange={(e) => setDraft({ ...draft, category_id: e.target.value || null })}
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {draft.placement === "offer" && (
                <label>
                  Colour
                  <select
                    value={draft.tone}
                    onChange={(e) => setDraft({ ...draft, tone: e.target.value })}
                  >
                    <option value="yellow">Yellow</option>
                    <option value="pink">Pink</option>
                    <option value="blue">Blue</option>
                  </select>
                </label>
              )}
              <label>
                Banner photo (optional)
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploading(true);
                    const saved = await uploadPhoto(file);
                    setUploading(false);
                    if (saved) {
                      setDraft((d) => (d ? { ...d, image_url: saved } : d));
                      toast.success("Photo uploaded");
                    }
                  }}
                />
                <small>
                  {draft.image_url
                    ? "A photo is attached to this banner."
                    : "Without a photo the built-in picture is used."}
                </small>
              </label>
              {draft.image_url && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDraft({ ...draft, image_url: null })}
                >
                  Remove photo
                </Button>
              )}
              <label>
                Order on the page
                <Input
                  type="number"
                  min={0}
                  value={draft.position}
                  onChange={(e) => setDraft({ ...draft, position: Number(e.target.value) })}
                />
              </label>
              <label className="flex-row items-center">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                />
                Show on the homepage
              </label>
              <Button type="submit" disabled={uploading}>
                <Save />
                Save banner
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export interface AdminOrder {
  id: string;
  created_at: string;
  status: string;
  payment_method: string;
  payment_status: string;
  coupon_code: string;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  items: unknown;
  address: unknown;
}
interface OrderItem {
  name?: string;
  pack_size?: string;
  quantity?: number;
  price?: number;
}

export function OrderDetailsDialog({
  order,
  onClose,
}: {
  order: AdminOrder | null;
  onClose: () => void;
}) {
  const items = (Array.isArray(order?.items) ? order.items : []) as OrderItem[];
  const address = (
    order?.address && typeof order.address === "object" ? order.address : {}
  ) as Record<string, string | undefined>;
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order #{order?.id.slice(0, 8).toUpperCase()}</DialogTitle>
        </DialogHeader>
        {order && (
          <div className="flex flex-col gap-5 text-sm">
            <p>
              {new Date(order.created_at).toLocaleString("en-IN")} · <strong>{order.status}</strong>
            </p>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Pack size</th>
                    <th>Qty</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={i}>
                      <td>{item.name}</td>
                      <td>{item.pack_size}</td>
                      <td>{item.quantity}</td>
                      <td>{money((item.price ?? 0) * (item.quantity ?? 0))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <section>
                <h3 className="font-bold mb-2">Delivery address</h3>
                <p>
                  {address["name"]} · {address["phone"]}
                </p>
                <p className="mt-1">
                  {address["address"]}, {address["pincode"]}
                </p>
                {address["instructions"] && <p className="mt-1">Note: {address["instructions"]}</p>}
              </section>
              <section>
                <h3 className="font-bold mb-2">Payment</h3>
                <p>
                  {order.payment_method === "cod"
                    ? "Cash on delivery"
                    : order.payment_method.toUpperCase()}{" "}
                  · {order.payment_status}
                </p>
                <p className="mt-1">Subtotal {money(order.subtotal)}</p>
                <p>Delivery {money(order.delivery_fee)}</p>
                <p>
                  Discount −{money(order.discount)}
                  {order.coupon_code && ` (${order.coupon_code})`}
                </p>
                <p className="font-bold mt-1">Total {money(order.total)}</p>
              </section>
            </div>
            <Button variant="outline" className="no-print" onClick={() => window.print()}>
              <Printer />
              Print order
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
