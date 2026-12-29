import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag, ArrowRight, Tag, ShieldCheck, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useStore } from "./store";
import { QuantityControl } from "./product-card";
import { money } from "@/data/catalogData";
import { productImageUrl } from "@/lib/product-image";
import DeliveryDetails from "../../checkout/DeliveryDetails";
import { useDeliveryForm } from "../../checkout/useDeliveryForm";
import { appendMapsLink, toDeliveryPayload } from "../../checkout/delivery";

/** Store WhatsApp number (country code + number, digits only) that receives every order. */
const STORE_WHATSAPP = "917771999107";

export function CartPage({ checkout = false }: { checkout?: boolean }) {
  const { cart, products, totals, settings, user, clear } = useStore();
  const nav = useNavigate();
  const delivery = useDeliveryForm();

  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const [discount, setDiscount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [save, setSave] = useState(true);

  const apply = async () => {
    const { data: rows, error } = await supabase.rpc("validate_coupon", { _code: coupon.trim() });
    const data = rows?.[0];
    if (error || !data || totals.subtotal < data.minimum) {
      toast.error("Coupon is invalid or minimum order value is not met");
      return;
    }
    setDiscount(
      Math.min(
        totals.subtotal,
        data.max_discount,
        data.kind === "fixed" ? data.value : (totals.subtotal * data.value) / 100,
      ),
    );
    setApplied(data.code);
    toast.success("Coupon applied");
  };

  /** The clean order message that opens in WhatsApp. */
  const buildWhatsappMessage = (
    orderId: string,
    fullAddress: string,
    payable: number,
    details: ReturnType<typeof toDeliveryPayload>,
  ) => {
    const lines = products.flatMap((p) =>
      p.variants
        .filter((v) => (cart[v.id] ?? 0) > 0)
        .map((v, i) => {
          const qty = cart[v.id] ?? 0;
          return `${i + 1}. ${p.name} (${v.pack_size}) x ${qty} = ${money(v.price * qty)}`;
        }),
    );
    const parts = [
      "*New order*",
      `Order: #${orderId.slice(0, 8).toUpperCase()}`,
      "",
      `*Name:* ${details.fullName}`,
      `*Mobile:* ${details.mobile}`,
      "",
      "*Items*",
      ...lines,
      "",
      `Item total: ${money(totals.subtotal)}`,
      `Delivery: ${totals.delivery ? money(totals.delivery) : "FREE"}`,
      ...(discount > 0 ? [`Coupon ${applied}: -${money(discount)}`] : []),
      `*Total bill: ${money(payable)}* (Cash on delivery)`,
      "",
      `*Address:* ${fullAddress}`,
      ...(details.note ? [`*Note:* ${details.note}`] : []),
    ];
    return appendMapsLink(parts.join("\n"), details.mapsUrl);
  };

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delivery.validate()) return;

    if (!settings.accepting_orders) {
      toast.error("The store is not accepting orders right now. Please try again later.");
      return;
    }
    const unavailable = products.filter(
      (product) => product.is_demo && product.variants.some((v) => (cart[v.id] ?? 0) > 0),
    );
    if (unavailable.length > 0) {
      toast.error(
        `Not available for ordering yet: ${unavailable.map((p) => p.name).join(", ")}. Please remove ${
          unavailable.length > 1 ? "them" : "it"
        } from your basket.`,
      );
      return;
    }

    const details = toDeliveryPayload(delivery.form);
    const streetAddress = [details.house, details.area].filter(Boolean).join(", ");
    const fullAddress = `${streetAddress}, ${details.city} - ${details.pincode}`;

    setBusy(true);
    // Open the WhatsApp tab right now, inside the tap, so the browser does not block it later.
    const waWindow = window.open("", "_blank");
    const abort = (message: string) => {
      waWindow?.close();
      toast.error(message);
      setBusy(false);
    };

    // Customers do not need an account: a guest session is created on the spot if needed.
    let orderUser = user;
    if (!orderUser) {
      const { data: guest, error: guestError } = await supabase.auth.signInAnonymously();
      if (guestError || !guest.user) {
        abort(
          "Guest ordering is not switched on yet. Enable 'Anonymous sign-ins' in Supabase Auth.",
        );
        return;
      }
      orderUser = guest.user;
    }

    const a = {
      name: details.fullName,
      phone: details.mobile,
      address: streetAddress,
      pincode: details.pincode,
      label: "Home",
      // The map link is also added to the note so it shows in the admin order details.
      instructions: details.mapsUrl
        ? `${details.note}${details.note ? "\n" : ""}Location: ${details.mapsUrl}`
        : details.note,
      city: details.city,
      ...(details.lat != null && details.lng != null && details.mapsUrl
        ? { latitude: details.lat, longitude: details.lng, maps_link: details.mapsUrl }
        : {}),
    };

    const { data, error } = await supabase.rpc("place_order", {
      _items: cart as Json,
      _address: a as Json,
      _coupon: applied,
    });
    if (error) {
      abort(error.message);
      return;
    }

    if (save) {
      await supabase.from("addresses").insert({
        user_id: orderUser.id,
        name: details.fullName,
        phone: details.mobile,
        address: streetAddress,
        pincode: details.pincode,
        label: "Home",
      });
    }

    // Build the message while the cart is still filled, then open WhatsApp.
    const waUrl = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(
      buildWhatsappMessage(String(data), fullAddress, totals.total - discount, details),
    )}`;
    if (waWindow) waWindow.location.href = waUrl;
    else
      toast.info("Order placed! Send the details to the store on WhatsApp.", {
        duration: 15000,
        action: { label: "Open WhatsApp", onClick: () => window.open(waUrl, "_blank") },
      });

    clear();
    toast.success("Your order has been placed");
    nav({ to: "/order/$id", params: { id: data } });
    setBusy(false);
  };

  if (!totals.count)
    return (
      <div className="page-container empty-state">
        <ShoppingBag />
        <h2>Your basket is waiting</h2>
        <p>Fill it with fresh finds and everyday favourites.</p>
        <Button asChild>
          <Link to="/">
            Start shopping <ArrowRight />
          </Link>
        </Button>
      </div>
    );

  return (
    <div className="page-container">
      <h1 className="page-title">{checkout ? "Checkout" : "Your basket"}</h1>
      <p className="page-subtitle">
        {totals.count} items · {settings.eta}-minute delivery estimate
      </p>
      <div className="cart-layout">
        <div>
          {checkout ? (
            <form id="checkout-form" className="space-y-5" onSubmit={place}>
              <DeliveryDetails delivery={delivery} />

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={save}
                  onChange={(e) => setSave(e.target.checked)}
                />{" "}
                Save this address
              </label>

              <div className="border-t pt-5">
                <h2 className="text-lg font-bold mb-4">Payment method</h2>
                <label className="flex items-center gap-2">
                  <input type="radio" checked readOnly />
                  Cash on delivery
                </label>
                <p className="notice">
                  Online payment will be available after merchant verification. After you place
                  the order, WhatsApp opens with your order details to send to the store.
                </p>
              </div>
            </form>
          ) : (
            <div className="cart-items">
              {products.flatMap((p) =>
                p.variants
                  .filter((v) => cart[v.id])
                  .map((v) => (
                    <div className="cart-item" key={v.id}>
                      <img src={productImageUrl(p)} alt={p.name} />
                      <div>
                        <Link to="/product/$id" params={{ id: p.id }}>
                          <h3>{p.name}</h3>
                        </Link>
                        <p>{v.pack_size}</p>
                        <strong>{money(v.price * (cart[v.id] ?? 0))}</strong>
                        {p.is_demo && <p>Sample product</p>}
                      </div>
                      <QuantityControl variant={v} product={p} />
                    </div>
                  )),
              )}
            </div>
          )}
          <div className="policy-row">
            <Truck />
            Delivered from Maa Bhagwati Grocery Shop, Lasudia Mori
          </div>
          <Button variant="outline" asChild className="mt-4">
            <Link to="/">Continue shopping</Link>
          </Button>
        </div>
        <aside className="bill-summary">
          <h2>Bill details</h2>
          <div className="bill-row">
            <span>Item total</span>
            <span>{money(totals.subtotal)}</span>
          </div>
          <div className="bill-row">
            <span>Delivery charge</span>
            <span>{totals.delivery ? money(totals.delivery) : "FREE"}</span>
          </div>
          {discount > 0 && (
            <div className="bill-row text-primary">
              <span>Coupon · {applied}</span>
              <span>−{money(discount)}</span>
            </div>
          )}
          <div className="flex gap-2 mt-5">
            <Input
              aria-label="Coupon code"
              placeholder="Enter coupon code"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
            />
            <Button variant="outline" onClick={apply}>
              <Tag />
              Apply
            </Button>
          </div>
          <div className="bill-row total">
            <span>To pay</span>
            <span>{money(totals.total - discount)}</span>
          </div>
          {totals.savings + discount > 0 && (
            <div className="savings-note">
              You’re saving {money(totals.savings + discount)} on this basket
            </div>
          )}
          {!settings.accepting_orders && (
            <div className="notice">
              The store is not accepting orders right now.
            </div>
          )}
          {checkout ? (
            <Button
              className="w-full mt-4"
              type="submit"
              form="checkout-form"
              disabled={busy}
            >
              {busy ? "Placing order…" : "Place COD order"}
              <ArrowRight />
            </Button>
          ) : (
            <Button asChild className="w-full mt-4">
              <Link to="/checkout">
                Proceed to checkout <ArrowRight />
              </Link>
            </Button>
          )}
          <div className="policy-row justify-center">
            <ShieldCheck size={15} />
            Secure checkout
          </div>
        </aside>
      </div>
    </div>
  );
}