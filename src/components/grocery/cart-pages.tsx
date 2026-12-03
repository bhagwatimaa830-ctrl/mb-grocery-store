import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag, ArrowRight, Tag, ShieldCheck, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useStore } from "./store";
import { QuantityControl } from "./product-card";
import { money, productImages } from "@/data/catalogData";
export function CartPage({ checkout = false }: { checkout?: boolean }) {
  const { cart, products, totals, settings, user, clear } = useStore();
  const nav = useNavigate();
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const [discount, setDiscount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [house, setHouse] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pincode, setPincode] = useState("452010");
  const [instructions, setInstructions] = useState("");
  const [label, setLabel] = useState("Home");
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
  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info("Please sign in to place your order");
      return;
    }
    if (
      products.some((product) => product.is_demo && product.variants.some((v) => cart[v.id] > 0))
    ) {
      toast.error("Sample catalog products cannot be ordered.");
      return;
    }
    setBusy(true);
    const a = {
      name,
      phone,
      address: `${house}, ${address}${landmark ? ", " + landmark : ""}`,
      pincode,
      label,
      instructions,
      city: "Indore",
    };
    const { data, error } = await supabase.rpc("place_order", {
      _items: cart as Json,
      _address: a as Json,
      _coupon: applied,
    });
    if (error) toast.error(error.message);
    else {
      if (save)
        await supabase
          .from("addresses")
          .insert({ user_id: user.id, name, phone, address: a.address, pincode, label });
      clear();
      toast.success("Your order has been placed");
      nav({ to: "/order/$id", params: { id: data } });
    }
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
            <>
              <h2 className="text-lg font-bold mb-5">Delivery details</h2>
              {!user && (
                <div className="notice">
                  Sign in to checkout securely.{" "}
                  <Link className="text-primary font-bold" to="/auth">
                    Sign in
                  </Link>
                </div>
              )}
              <form id="checkout-form" className="checkout-form" onSubmit={place}>
                <label>
                  Full name
                  <Input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </label>
                <label>
                  Mobile number
                  <Input
                    required
                    pattern="[6-9][0-9]{9}"
                    inputMode="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    autoComplete="tel"
                  />
                </label>
                <label>
                  House / flat number
                  <Input required value={house} onChange={(e) => setHouse(e.target.value)} />
                </label>
                <label>
                  Landmark
                  <Input value={landmark} onChange={(e) => setLandmark(e.target.value)} />
                </label>
                <label className="full-width">
                  Street and area
                  <Textarea
                    required
                    minLength={10}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    autoComplete="street-address"
                  />
                </label>
                <label>
                  City
                  <Input readOnly value="Indore" />
                </label>
                <label>
                  Pincode
                  <Input
                    required
                    pattern="[0-9]{6}"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    maxLength={6}
                  />
                </label>
                <label>
                  Address type
                  <select
                    className="border rounded-md p-2"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  >
                    <option>Home</option>
                    <option>Work</option>
                    <option>Other</option>
                  </select>
                </label>
                <label className="full-width">
                  Delivery instructions
                  <Textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </label>
                <label className="full-width flex-row items-center">
                  <input
                    type="checkbox"
                    checked={save}
                    onChange={(e) => setSave(e.target.checked)}
                  />{" "}
                  Save this address
                </label>
                <div className="full-width border-t pt-5">
                  <h2 className="text-lg font-bold mb-4">Payment method</h2>
                  <label className="flex-row items-center">
                    <input type="radio" checked readOnly />
                    Cash on delivery
                  </label>
                  <p className="notice">
                    Online payment will be available after merchant verification.
                  </p>
                </div>
              </form>
            </>
          ) : (
            <div className="cart-items">
              {products.flatMap((p) =>
                p.variants
                  .filter((v) => cart[v.id])
                  .map((v) => (
                    <div className="cart-item" key={v.id}>
                      <img src={p.image_url ?? productImages[p.image_index]} alt={p.name} />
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
              The store is preparing to accept orders. Sample products cannot be purchased.
            </div>
          )}
          {checkout ? (
            <Button
              className="w-full mt-4"
              type="submit"
              form="checkout-form"
              disabled={busy || !user}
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
