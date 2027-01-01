import { useState } from "react";
import { SalesReport } from "./sales-report";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Trash2, Download, Package, ShieldCheck, Save, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "./store";
import { StoreSettingsPanel } from "./store-settings";
import { GalleryImagesField } from "./gallery-images-field";
import { productImageUrl } from "@/lib/product-image";
import { toStorageRef } from "./product-gallery";
import { CategoryCollageField } from "./category-collage-field";
import { emptyCollage, normalizeCollage } from "./collage-photos";
import { CategoryIconManager } from "./category-icon-manager";
import { HomeSettingsPanel } from "./home-settings-panel";
import {
  BannersTab,
  OrderDetailsDialog,
  PicturePicker,
  newCategoryId,
  uploadPhoto,
  variantFields,
  type AdminOrder,
} from "./admin-extras";
import { money, type Product, type Variant } from "@/data/catalogData";
import { getAdminData } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { mustWrite } from "@/lib/db-write";
import { toast } from "sonner";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** True only for real UUIDs, so sample ids like "display-..." never reach Supabase uuid columns. */
const isUuid = (value: string | null | undefined): value is string =>
  typeof value === "string" && UUID_RE.test(value);

export function AdminPage() {
  const { user, products, categories, settings } = useStore();
  const qc = useQueryClient();
  const getData = useServerFn(getAdminData);
  const [tab, setTab] = useState("Overview");
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("atta");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [gallery, setGallery] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [active, setActive] = useState(true);
  const [catImage, setCatImage] = useState(0);
  const [viewOrder, setViewOrder] = useState<AdminOrder | null>(null);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponValue, setCouponValue] = useState("10");
  const [couponKind, setCouponKind] = useState("percentage");
  const [couponMinimum, setCouponMinimum] = useState("199");
  const [couponMax, setCouponMax] = useState("100");
  const [couponExpiry, setCouponExpiry] = useState("");
  const [couponLimit, setCouponLimit] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [catName, setCatName] = useState("");
  const [catId, setCatId] = useState("");
  const [catSubs, setCatSubs] = useState("");
  const [catSection, setCatSection] = useState("Grocery & Kitchen");
  const [catCollage, setCatCollage] = useState<string[]>(emptyCollage);
  const [editedConfig, setConfig] = useState<typeof settings | null>(null);
  const config = editedConfig ?? settings;
  const { data, error, isLoading } = useQuery({
    queryKey: ["admin-data", user?.id],
    queryFn: () => getData(),
    enabled: !!user,
    retry: false,
  });
  // Refetches the admin data and the storefront catalog right away (not just marks them stale),
  // so a saved photo shows on the storefront without waiting for the 30s auto-refresh.
  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-data"] }),
      qc.refetchQueries({ queryKey: ["catalog"] }),
    ]);
  };
  const startEdit = async (p: Product | null) => {
    setEdit(p);
    setName(p?.name ?? "");
    setCategory(p?.category_id ?? categories[0]?.id ?? "");
    setDescription(p?.description ?? "");
    setImageUrl(p?.image_url ?? "");
    setGallery(p?.gallery_images ?? []);
    setActive(p?.active ?? true);
    setVariants(
      p?.variants.map((v) => ({ ...v })) ?? [
        {
          id: crypto.randomUUID(),
          product_id: "",
          pack_size: "1 kg",
          price: 0,
          mrp: 0,
          stock: 0,
          sku: "",
        },
      ],
    );
    if (p) {
      const { data: raw, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", p.id)
        .single();
      if (error) {
        toast.error(error.message);
        return;
      }
      const row = raw as any;
      setImageUrl(row.image_url ?? "");
      setGallery(row.gallery_images ?? []);
    }
    setOpen(true);
  };
  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variants.length) {
      toast.error("Add at least one pack size");
      return;
    }
    if (variants.some((v) => v.mrp < v.price)) {
      toast.error("MRP cannot be lower than the selling price");
      return;
    }
    const editId = edit?.id;
    const id = isUuid(editId) ? editId : crypto.randomUUID();
    // Sample/non-UUID variant ids are replaced too, so they can be saved safely.
    const variantRows = variants.map((v) => ({ ...v, id: isUuid(v.id) ? v.id : crypto.randomUUID() }));
    const primaryVariant = variantRows[0];
    const record = {
      id,
      name,
      category_id: category,
      description,
      // Save portable `storage:<path>` refs (never expiring signed/public URLs).
      image_url: toStorageRef(imageUrl) || null,
      gallery_images: [...new Set(gallery.map((src) => toStorageRef(src)).filter(Boolean))],
      price: primaryVariant?.price ?? 0,
      mrp: primaryVariant?.mrp ?? null,
      unit: primaryVariant?.pack_size ?? "",
      stock: variantRows.reduce((total, variant) => total + variant.stock, 0),
      is_active: active,
    };
    if (!(await mustWrite(supabase.from("products").upsert(record as never).select(), "Product save")))
      return;
    const variantsOk = await mustWrite(
      supabase
        .from("variants")
        .upsert(
          variantRows.map((v, i) => ({
            id: v.id,
            product_id: id,
            label: v.pack_size,
            price: v.price,
            mrp: v.mrp,
            stock: v.stock,
            sku:
              (!v.sku.startsWith("display-") && v.sku.trim()) ||
              `${id.slice(0, 8)}-${v.id.slice(0, 6)}-${i + 1}`,
          })),
        )
        .select(),
      "Pack sizes save",
    );
    if (!variantsOk) {
      await refresh();
      return;
    }
    const removed = (edit?.variants ?? [])
      .map((v) => v.id)
      .filter(isUuid)
      .filter((vid) => !variantRows.some((v) => v.id === vid));
    if (
      removed.length &&
      !(await mustWrite(
        supabase.from("variants").delete().in("id", removed).select(),
        "Pack size delete",
      ))
    ) {
      await refresh();
      return;
    }
    setOpen(false);
    await refresh();
    toast.success("Product saved");
  };
  if (!user)
    return (
      <div className="page-container empty-state">
        <ShieldCheck />
        <h2>Store team access</h2>
        <p>Sign in with your authorized administrator account.</p>
        <Button asChild>
          <Link to="/admin/login">Admin sign in</Link>
        </Button>
      </div>
    );
  if (isLoading) return <div className="page-container">Loading store management…</div>;
  if (error || !data)
    return (
      <div className="page-container empty-state">
        <ShieldCheck />
        <h2>Access restricted</h2>
        <p>Your account has not been assigned store administrator access.</p>
        <Button asChild variant="outline">
          <Link to="/account">Back to account</Link>
        </Button>
      </div>
    );
  const total = data.orders
    .filter((o) => o.status !== "Cancelled")
    .reduce((sum, o) => sum + o.total, 0);
  const lowStock = products.flatMap((p) => p.variants).filter((v) => v.stock < 5).length;
  const tabs = [
    "Overview",
    "Products",
    "Categories",
    "Banners",
    "Inventory",
    "Orders",
    "Customers",
    "Coupons",
    "Settings",
    "Reports",
  ];
  return (
    <div className="page-container">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="page-title">Store management</h1>
          <p className="page-subtitle mb-0">Maa Bhagwati Grocery Shop · Indore</p>
        </div>
        <span className="status-label">Authorized administrator</span>
      </div>
      <nav className="admin-tabs">
        {tabs.map((t) => (
          <Button key={t} variant={tab === t ? "default" : "ghost"} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </nav>
      {tab === "Overview" && (
        <>
          <h2 className="text-xl font-bold">Your store at a glance</h2>
          <div className="admin-metrics">
            {[
              ["Total sales", money(total)],
              ["Total orders", data.orders.length],
              ["Customers", data.customers.length],
              ["Products", products.length],
              [
                "Pending orders",
                data.orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status)).length,
              ],
              ["Completed orders", data.orders.filter((o) => o.status === "Delivered").length],
              ["Cancelled orders", data.orders.filter((o) => o.status === "Cancelled").length],
              ["Low-stock variants", lowStock],
            ].map(([label, val]) => (
              <div className="metric" key={label}>
                <small>{label}</small>
                <strong>{val}</strong>
              </div>
            ))}
          </div>
          <h2 className="text-xl font-bold mt-8 mb-5">Recent orders</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.slice(0, 10).map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id.slice(0, 8)}</td>
                    <td>{new Date(o.created_at).toLocaleDateString("en-IN")}</td>
                    <td>{o.status}</td>
                    <td>{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.orders.length && (
              <p className="notice">
                New orders will appear here when your store starts accepting orders.
              </p>
            )}
          </div>
        </>
      )}
      {tab === "Products" && (
        <>
          <div className="flex gap-3 justify-between mb-5">
            <Input
              aria-label="Search products to manage"
              placeholder="Search products"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-sm"
            />
            <Button onClick={() => void startEdit(null)}>
              <Plus />
              Add product
            </Button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Pack size</th>
                  <th>Category</th>
                  <th>Price · Stock</th>
                  <th>Catalog state</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products
                  .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
                  .map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <img src={productImageUrl(p)} alt="" />
                          {p.name}
                        </div>
                      </td>
                      <td>{p.variants[0]?.pack_size ?? "—"}</td>
                      <td>{categories.find((c) => c.id === p.category_id)?.name}</td>
                      <td>
                        {p.variants[0]
                          ? `${money(p.variants[0].price)} · ${p.variants.reduce((s, v) => s + v.stock, 0)} in stock`
                          : "No pack sizes"}
                      </td>
                      <td>{!p.active ? "Hidden" : p.is_demo ? "Sample" : "Live"}</td>
                      <td>
                        <div className="flex">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${p.name}`}
                            onClick={() => void startEdit(p)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${p.name}`}
                            onClick={async () => {
                              if (!window.confirm(`Delete ${p.name}?`)) return;
                              if (
                                await mustWrite(
                                  supabase.from("products").delete().eq("id", p.id).select(),
                                  "Delete product",
                                )
                              ) {
                                await refresh();
                              }
                            }}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === "Categories" && (
        <>
          <Button
            className="mb-5"
            onClick={() => {
              setCatId("");
              setCatName("");
              setCatSubs("");
              setCatImage(0);
              setCatCollage(emptyCollage());
              setCategoryOpen(true);
            }}
          >
            <Plus />
            Add category
          </Button>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Section</th>
                  <th>Visibility</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.section}</td>
                    <td>
                      <input
                        aria-label={`Show ${c.name}`}
                        type="checkbox"
                        checked={c.visible}
                        onChange={async (e) => {
                          if (
                            await mustWrite(
                              supabase
                                .from("categories")
                                .update({ visible: e.target.checked } as never)
                                .eq("id", c.id)
                                .select(),
                              "Category visibility",
                            )
                          ) {
                            await refresh();
                          }
                        }}
                      />
                    </td>
                    <td>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit category ${c.name}`}
                        onClick={() => {
                          setCatId(c.id);
                          setCatName(c.name);
                          setCatSection(c.section);
                          setCatSubs(c.subcategories.join(", "));
                          setCatImage(c.image_index);
                          setCatCollage(normalizeCollage(c.collage_images ?? []));
                          setCategoryOpen(true);
                        }}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete category ${c.name}`}
                        onClick={async () => {
                          if (!confirm("Delete this category? Remove its products first.")) return;
                          if (
                            await mustWrite(
                              supabase.from("categories").delete().eq("id", c.id).select(),
                              "Delete category",
                            )
                          ) {
                            await refresh();
                          }
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <CategoryIconManager />
        </>
      )}
      {tab === "Banners" && (
        <>
          <HomeSettingsPanel />
          <BannersTab onChanged={refresh} />
        </>
      )}
      {tab === "Inventory" && (
        <>
          <h2 className="text-xl font-bold mb-4">Variant-level inventory</h2>
          <p className="notice">
            Sample products remain unavailable for checkout even when their stock is changed. Switch
            the product to live only after verifying it.
          </p>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Pack size</th>
                  <th>SKU</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Update</th>
                </tr>
              </thead>
              <tbody>
                {products.flatMap((p) =>
                  p.variants.map((v) => (
                    <tr key={v.id}>
                      <td>{p.name}</td>
                      <td>{v.pack_size}</td>
                      <td>{v.sku}</td>
                      <td>{v.stock}</td>
                      <td>
                        {v.stock === 0 ? "Out of stock" : v.stock < 5 ? "Low stock" : "In stock"}
                      </td>
                      <td>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            const input = prompt("Enter verified stock quantity", String(v.stock));
                            if (input === null) return;
                            const n = Number(input);
                            if (!Number.isInteger(n) || n < 0) {
                              toast.error("Stock must be a non-negative whole number");
                              return;
                            }
                            if (
                              await mustWrite(
                                supabase.from("variants").update({ stock: n }).eq("id", v.id).select(),
                                "Stock update",
                              )
                            ) {
                              await refresh();
                              toast.success("Stock updated");
                            }
                          }}
                        >
                          <Package />
                          Update stock
                        </Button>
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
          <h3 className="text-lg font-bold mt-8 mb-4">Recent stock changes</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th>Before</th>
                  <th>After</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.inventory.map((h) => (
                  <tr key={h.id}>
                    <td>{h.variant_id}</td>
                    <td>{h.previous_stock}</td>
                    <td>{h.new_stock}</td>
                    <td>{new Date(h.created_at).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === "Orders" && (
        <>
          <Input
            placeholder="Search by order ID, name or phone"
            aria-label="Search orders"
            className="max-w-sm mb-5"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.orders
                  .filter((o) => {
                    const a = o.address as Record<string, string>;
                    const q = search.toLowerCase();
                    return (
                      o.id.includes(q) ||
                      (a["name"] ?? "").toLowerCase().includes(q) ||
                      (a["phone"] ?? "").includes(q)
                    );
                  })
                  .map((o) => (
                    <tr key={o.id}>
                      <td>#{o.id.slice(0, 8)}</td>
                      <td>
                        {(o.address as Record<string, string>)["name"]}
                        <small className="block">
                          {(o.address as Record<string, string>)["phone"]}
                        </small>
                      </td>
                      <td>{money(o.total)}</td>
                      <td>
                        {o.payment_method.toUpperCase()} · {o.payment_status}
                      </td>
                      <td>
                        <select
                          value={o.status}
                          onChange={async (e) => {
                            if (
                              await mustWrite(
                                supabase
                                  .from("orders")
                                  .update({ status: e.target.value })
                                  .eq("id", o.id)
                                  .select(),
                                "Order status update",
                              )
                            ) {
                              await refresh();
                            }
                          }}
                        >
                          {[
                            "Order Placed",
                            "Order Confirmed",
                            "Preparing",
                            "Ready for Dispatch",
                            "Out for Delivery",
                            "Delivered",
                            "Cancelled",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <Button variant="outline" size="sm" onClick={() => setViewOrder(o)}>
                          View details
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {tab === "Customers" && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Total spent</th>
              </tr>
            </thead>
            <tbody>
              {data.customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.display_name || "Customer"}</td>
                  <td>{c.phone || "Not provided"}</td>
                  <td>{data.orders.filter((o) => o.user_id === c.id).length}</td>
                  <td>
                    {money(
                      data.orders
                        .filter((o) => o.user_id === c.id && o.status !== "Cancelled")
                        .reduce((s, o) => s + o.total, 0),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === "Coupons" && (
        <>
          <Button
            className="mb-5"
            onClick={() => {
              setCouponCode("");
              setCouponOpen(true);
            }}
          >
            <Plus />
            Create coupon
          </Button>
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th>Minimum</th>
                <th>Active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.coupons.map((c) => (
                <tr key={c.code}>
                  <td>{c.code}</td>
                  <td>{c.kind === "percentage" ? `${c.value}%` : money(c.value)}</td>
                  <td>{money(c.minimum)}</td>
                  <td>
                    <input
                      type="checkbox"
                      checked={c.active}
                      aria-label={`Active coupon ${c.code}`}
                      onChange={async (e) => {
                        if (
                          await mustWrite(
                            supabase
                              .from("coupons")
                              .update({ active: e.target.checked })
                              .eq("code", c.code)
                              .select(),
                            "Coupon status",
                          )
                        ) {
                          await refresh();
                        }
                      }}
                    />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit coupon ${c.code}`}
                      onClick={() => {
                        setCouponCode(c.code);
                        setCouponKind(c.kind);
                        setCouponValue(String(c.value));
                        setCouponMinimum(String(c.minimum));
                        setCouponMax(String(c.max_discount));
                        setCouponExpiry(c.expires_at?.slice(0, 16) ?? "");
                        setCouponLimit(c.usage_limit === null ? "" : String(c.usage_limit));
                        setCouponOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete coupon ${c.code}`}
                      onClick={async () => {
                        if (!confirm("Delete coupon?")) return;
                        if (
                          await mustWrite(
                            supabase.from("coupons").delete().eq("code", c.code).select(),
                            "Delete coupon",
                          )
                        ) {
                          await refresh();
                        }
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      {tab === "Settings" && (
        <div className="space-y-6">
          <StoreSettingsPanel />
          <form
            className="admin-form max-w-3xl"
            onSubmit={async (e) => {
              e.preventDefault();
              // The live table uses store_name / phone / address / is_open, and its id is a uuid.
              const payload = {
                store_name: config.name,
                phone: config.contact_number,
                address: config.store_address ?? "",
                delivery_fee: config.delivery_fee,
                free_delivery_above: config.free_delivery_above,
                is_open: config.accepting_orders,
                eta: config.eta,
                minimum_order: config.minimum_order,
                opening_hours: config.opening_hours ?? "",
                handling_fee: config.handling_fee ?? 0,
                replacement_policy: config.replacement_policy,
                serviceable_pincodes: config.serviceable_pincodes.filter(Boolean),
                cancellation_statuses: (config.cancellation_statuses ?? []).filter(Boolean),
                updated_at: new Date().toISOString(),
              };
              const { data: existing, error } = await supabase
                .from("store_settings")
                .select("id")
                .limit(1)
                .single();
              if (error) {
                toast.error(error.message);
                return;
              }
              const ok = await mustWrite(
                supabase
                  .from("store_settings")
                  .update(payload as never)
                  .eq("id", existing.id)
                  .select(),
                "Settings save",
              );
              if (!ok) return;
              await refresh();
              await qc.invalidateQueries({ queryKey: ["store-layout"] });
              setConfig(null);
              toast.success("Store settings saved");
            }}
          >
            <label>
              Business name
              <Input
                value={config.name}
                onChange={(e) => setConfig({ ...config, name: e.target.value })}
              />
            </label>
            <label>
              Contact number
              <Input
                value={config.contact_number}
                onChange={(e) => setConfig({ ...config, contact_number: e.target.value })}
              />
            </label>
            {(
              [
                ["eta", "Delivery estimate (minutes)"],
                ["delivery_fee", "Delivery fee (₹)"],
                ["free_delivery_above", "Free delivery above (₹)"],
                ["minimum_order", "Minimum order (₹)"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <Input
                  type="number"
                  min="0"
                  required
                  value={config[key]}
                  onChange={(e) => setConfig({ ...config, [key]: Number(e.target.value) })}
                />
              </label>
            ))}
            <label>
              Opening hours
              <Input
                value={config.opening_hours ?? ""}
                onChange={(e) => setConfig({ ...config, opening_hours: e.target.value })}
              />
            </label>
            <label>
              Store address
              <Input
                value={config.store_address ?? ""}
                onChange={(e) => setConfig({ ...config, store_address: e.target.value })}
              />
            </label>
            <label>
              Handling fee
              <Input
                type="number"
                min="0"
                value={config.handling_fee ?? 0}
                onChange={(e) => setConfig({ ...config, handling_fee: Number(e.target.value) })}
              />
            </label>
            <label>
              Cancelable statuses (comma separated)
              <Input
                value={(config.cancellation_statuses ?? []).join(",")}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    cancellation_statuses: e.target.value.split(",").map((s) => s.trim()),
                  })
                }
              />
            </label>
            <label>
              Replacement policy
              <Input
                value={config.replacement_policy}
                onChange={(e) => setConfig({ ...config, replacement_policy: e.target.value })}
              />
            </label>
            <label>
              Serviceable pincodes
              <Input
                value={config.serviceable_pincodes.join(",")}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    serviceable_pincodes: e.target.value.split(",").map((s) => s.trim()),
                  })
                }
              />
            </label>
            <label className="flex-row items-center">
              <input
                type="checkbox"
                checked={config.accepting_orders}
                onChange={(e) => setConfig({ ...config, accepting_orders: e.target.checked })}
              />{" "}
              Accept orders from verified live inventory
            </label>
            <Button type="submit">
              <Save />
              Save settings
            </Button>
          </form>
        </div>
      )}
      {tab === "Reports" && (
        <>
          <h2 className="text-xl font-bold">Sales & order report</h2>
          <SalesReport orders={data.orders} />
          <div className="admin-metrics">
            <div className="metric">
              <small>Total revenue</small>
              <strong>{money(total)}</strong>
            </div>
            <div className="metric">
              <small>Average order value</small>
              <strong>{money(data.orders.length ? total / data.orders.length : 0)}</strong>
            </div>
          </div>
          <Button
            onClick={() => {
              const rows = [
                ["Order ID", "Date", "Status", "Total"],
                ...data.orders.map((o) => [o.id, o.created_at, o.status, String(o.total)]),
              ];
              const csv = rows
                .map((row) => row.map((x) => '"' + x.replaceAll('"', '""') + '"').join(","))
                .join("\n");
              const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = "mb-grocery-orders.csv";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download />
            Export orders CSV
          </Button>
          <Button variant="outline" className="ml-3" onClick={() => window.print()}>
            <Printer />
            Print report
          </Button>
        </>
      )}
      <OrderDetailsDialog order={viewOrder} onClose={() => setViewOrder(null)} />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{edit ? "Edit product" : "Add product"}</DialogTitle>
          </DialogHeader>
          <form className="admin-form" onSubmit={saveProduct}>
            <label>
              Product name
              <Input required value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              Category
              <select
                className="border rounded-md p-2"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                }}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Description
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <label>
              Image URL
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
            </label>
            <label>
              Upload product photos
              <Input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  const saved = await uploadPhoto(file);
                  if (saved) {
                    setImageUrl(saved);
                    toast.success("Photo uploaded");
                  }
                  setUploading(false);
                }}
              />
            </label>
            <div className="col-span-full">
              <GalleryImagesField
                value={gallery}
                onChange={setGallery}
                upload={async (file) => {
                  const saved = await uploadPhoto(file);
                  if (!saved) throw new Error("Photo upload failed");
                  return saved;
                }}
              />
            </div>
            <div className="flex gap-4 flex-wrap">
              <label className="flex-row items-center">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                Shown in store
              </label>
            </div>
            <div className="col-span-full">
              <h3 className="font-bold mb-3">Pack sizes & inventory</h3>
              {variants.map((v, i) => (
                <div className="admin-form border-b pb-4 mb-4" key={v.id}>
                  {variantFields.map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <Input
                        required={key !== "sku"}
                        type={key === "pack_size" || key === "sku" ? "text" : "number"}
                        min={0}
                        step={key === "stock" ? 1 : "any"}
                        value={v[key]}
                        onChange={(e) =>
                          setVariants((list) =>
                            list.map((item, j) =>
                              j === i
                                ? {
                                    ...item,
                                    [key]:
                                      key === "pack_size" || key === "sku"
                                        ? e.target.value
                                        : Number(e.target.value),
                                  }
                                : item,
                            ),
                          )
                        }
                      />
                    </label>
                  ))}
                  <div className="flex items-end justify-between gap-3">
                    <span className="text-sm font-semibold">
                      {v.mrp > v.price && v.price > 0
                        ? `${Math.round((1 - v.price / v.mrp) * 100)}% off MRP`
                        : "No discount"}
                    </span>
                    {variants.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setVariants((list) => list.filter((_, j) => j !== i))}
                      >
                        <Trash2 />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setVariants([
                    ...variants,
                    {
                      id: crypto.randomUUID(),
                      product_id: edit?.id ?? "",
                      pack_size: "",
                      price: 0,
                      mrp: 0,
                      stock: 0,
                      sku: "",
                    },
                  ])
                }
              >
                <Plus />
                Add pack size
              </Button>
            </div>
            <Button type="submit" disabled={uploading} className="col-span-full">
              <Save />
              Save product
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={couponOpen} onOpenChange={setCouponOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save coupon</DialogTitle>
          </DialogHeader>
          <form
            className="account-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                await mustWrite(
                  supabase
                    .from("coupons")
                    .upsert({
                      code: couponCode.toUpperCase(),
                      kind: couponKind,
                      value: Number(couponValue),
                      minimum: Number(couponMinimum),
                      max_discount: Number(couponMax),
                      expires_at: couponExpiry ? new Date(couponExpiry).toISOString() : null,
                      usage_limit: couponLimit ? Number(couponLimit) : null,
                    })
                    .select(),
                  "Coupon save",
                )
              ) {
                setCouponOpen(false);
                await refresh();
                toast.success("Coupon saved");
              }
            }}
          >
            <label>
              Code
              <Input required value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
            </label>
            <label>
              Discount type
              <select value={couponKind} onChange={(e) => setCouponKind(e.target.value)}>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount</option>
              </select>
            </label>
            <label>
              Discount value
              <Input
                required
                type="number"
                min="1"
                value={couponValue}
                onChange={(e) => setCouponValue(e.target.value)}
              />
            </label>
            <label>
              Minimum order
              <Input
                type="number"
                min="0"
                value={couponMinimum}
                onChange={(e) => setCouponMinimum(e.target.value)}
              />
            </label>
            <label>
              Maximum discount
              <Input
                type="number"
                min="0"
                value={couponMax}
                onChange={(e) => setCouponMax(e.target.value)}
              />
            </label>
            <label>
              Expiry date
              <Input
                type="datetime-local"
                value={couponExpiry}
                onChange={(e) => setCouponExpiry(e.target.value)}
              />
            </label>
            <label>
              Usage limit (optional)
              <Input
                type="number"
                min="1"
                value={couponLimit}
                onChange={(e) => setCouponLimit(e.target.value)}
              />
            </label>
            <Button type="submit">Save coupon</Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Save category</DialogTitle>
          </DialogHeader>
          <form
            className="account-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const savedCategoryId =
                catId ||
                newCategoryId(
                  catName,
                  categories.map((c) => c.id),
                );
              const position = categories.find((c) => c.id === catId)?.position ?? categories.length;
              const ok = await mustWrite(
                supabase
                  .from("categories")
                  .upsert({
                    id: savedCategoryId,
                    name: catName,
                    section: catSection,
                    image_index: catImage,
                    subcategories: catSubs
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                    position,
                    sort_order: position,
                    collage_images: catCollage,
                  } as never)
                  .select(),
                "Category save",
              );
              if (!ok) return;
              setCategoryOpen(false);
              await refresh();
              toast.success("Category saved");
            }}
          >
            <label>
              Category name
              <Input required value={catName} onChange={(e) => setCatName(e.target.value)} />
            </label>
            <label>
              Section
              <select value={catSection} onChange={(e) => setCatSection(e.target.value)}>
                {[
                  "Grocery & Kitchen",
                  "Snacks & Drinks",
                  "Beauty & Personal Care",
                  "Household Essentials",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Subcategories (comma separated)
              <Textarea value={catSubs} onChange={(e) => setCatSubs(e.target.value)} />
            </label>
            <PicturePicker value={catImage} onChange={setCatImage} />
            <CategoryCollageField value={catCollage} onChange={setCatCollage} />
            <Button type="submit">Save category</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}