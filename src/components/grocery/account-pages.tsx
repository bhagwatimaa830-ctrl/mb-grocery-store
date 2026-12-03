import { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import {
  UserRound,
  MapPin,
  Heart,
  LogOut,
  ShoppingBag,
  ArrowRight,
  Package,
  Printer,
  RotateCcw,
} from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useStore } from "./store";
import { ProductCard } from "./product-card";
import { money } from "@/data/catalogData";
import { isMissingRelationError } from "@/lib/supabase-errors";
import type { Database } from "@/integrations/supabase/types";
type Order = Database["public"]["Tables"]["orders"]["Row"];
export function AuthPage({ admin = false }: { admin?: boolean }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const nav = useNavigate();
  const { user } = useStore();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { data, error } = signup
      ? await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: name } },
        })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (signup && !data.session) {
      setSent(true);
      return;
    }
    nav({ to: admin ? "/admin/dashboard" : "/account" });
  };
  const social = async (provider: "google" | "lovable") => {
    const r = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (r.error) toast.error(r.error.message);
    if (!r.redirected && !r.error) nav({ to: "/account" });
  };
  return (
    <div className="page-container">
      <div className="auth-panel">
        <span className="footer-brand">MB Grocery</span>
        <h1 className="mt-6">
          {admin ? "Store team sign in" : signup ? "Join your neighbourhood store" : "Welcome back"}
        </h1>
        {sent ? (
          <>
            <p>Check your email to confirm your account. You can sign in after confirmation.</p>
            <Button
              onClick={() => {
                setSignup(false);
                setSent(false);
              }}
            >
              Back to sign in
            </Button>
          </>
        ) : user && !admin ? (
          <>
            <p>You’re signed in as {user.email}.</p>
            <Button asChild>
              <Link to="/account">
                Go to account <ArrowRight />
              </Link>
            </Button>
          </>
        ) : (
          <>
            <p>
              {admin
                ? "Access is restricted to authorized store administrators."
                : "Fresh finds and your daily favourites are just a step away."}
            </p>
            <form className="account-form" onSubmit={submit}>
              {signup && (
                <label>
                  Your name
                  <Input required value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <label>
                Email address
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </label>
              <label>
                Password
                <Input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={signup ? "new-password" : "current-password"}
                />
              </label>
              <Button type="submit" disabled={busy}>
                {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
                <ArrowRight />
              </Button>
            </form>
            <Button
              variant="link"
              className="px-0 mt-2"
              onClick={async () => {
                if (!email) {
                  toast.info("Enter your email address first");
                  return;
                }
                const { error } = await supabase.auth.resetPasswordForEmail(email, {
                  redirectTo: window.location.origin + "/reset-password",
                });
                if (error) toast.error(error.message);
                else toast.success("Password reset link sent to your email");
              }}
            >
              Forgot password?
            </Button>
            {!admin && (
              <>
                <span className="auth-divider">OR CONTINUE WITH</span>
                <div className="account-form">
                  <Button variant="outline" onClick={() => social("google")}>
                    <GoogleIcon />
                    Continue with Google
                  </Button>
                  <Button variant="outline" onClick={() => social("lovable")}>
                    <LovableMark />
                    Continue with Lovable
                  </Button>
                </div>
                <Button variant="link" className="w-full mt-5" onClick={() => setSignup(!signup)}>
                  {signup ? "Already have an account? Sign in" : "New here? Create an account"}
                </Button>
                <div className="notice">
                  Mobile OTP sign-in will be available after SMS service setup.
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
export function ResetPassword() {
  const [password, setPassword] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    setRecovery(
      window.location.hash.includes("type=recovery") ||
        window.location.search.includes("type=recovery"),
    );
  }, []);
  return (
    <div className="page-container">
      <div className="auth-panel">
        <h1>Reset your password</h1>
        {done ? (
          <>
            <p>Password updated. Your account is ready.</p>
            <Button asChild>
              <Link to="/account">Go to account</Link>
            </Button>
          </>
        ) : recovery ? (
          <form
            className="account-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const { error } = await supabase.auth.updateUser({ password });
              if (error) toast.error(error.message);
              else setDone(true);
            }}
          >
            <p>Choose a new secure password.</p>
            <Input
              aria-label="New password"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit">Update password</Button>
          </form>
        ) : (
          <>
            <p>Open the recovery link from your email to reset your password.</p>
            <Button asChild>
              <Link to="/auth">Back to sign in</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
export function AccountPage() {
  const { user, products } = useStore();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [editing, setEditing] = useState(false);
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      if (error) {
        if (isMissingRelationError(error, "profiles")) {
          console.warn("Profiles table is unavailable; showing the account without profile data.");
          return null;
        }
        throw error;
      }
      return data;
    },
  });
  const { data: addresses = [] } = useQuery({
    queryKey: ["addresses", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) {
        if (isMissingRelationError(error, "addresses")) {
          console.warn("Addresses table is unavailable; showing no saved addresses.");
          return [];
        }
        throw error;
      }
      return data ?? [];
    },
  });
  const { data: favs = [] } = useQuery({
    queryKey: ["wishlist", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("wishlists")
        .select("product_id")
        .eq("user_id", user.id)
        .limit(100);
      if (error) {
        if (isMissingRelationError(error, "wishlists")) {
          console.warn("Wishlists table is unavailable; showing no saved products.");
          return [];
        }
        throw error;
      }
      return data ?? [];
    },
  });
  const { data: admin } = useQuery({
    queryKey: ["admin-role", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (error) {
        if (isMissingRelationError(error, "user_roles")) {
          console.warn("Admin role table is unavailable; admin access stays disabled.");
          return false;
        }
        throw error;
      }
      return data?.role === "admin";
    },
  });
  if (!user) return <AuthPage />;
  return (
    <div className="page-container">
      <h1 className="page-title">Hello, {profile?.display_name || "neighbour"}</h1>
      <p className="page-subtitle">{user.email}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" asChild>
          <Link to="/orders">
            <ShoppingBag />
            My orders
          </Link>
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setName(profile?.display_name ?? "");
            setPhone(profile?.phone ?? "");
            setEditing(!editing);
          }}
        >
          <UserRound />
          Edit profile
        </Button>
        {admin && (
          <Button variant="outline" asChild>
            <Link to="/admin">Manage store</Link>
          </Button>
        )}
        <Button
          variant="outline"
          onClick={async () => {
            await qc.cancelQueries();
            qc.clear();
            await supabase.auth.signOut();
            nav({ to: "/auth", replace: true });
          }}
        >
          <LogOut />
          Sign out
        </Button>
      </div>
      {editing && (
        <form
          className="account-form max-w-md mt-6"
          onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase
              .from("profiles")
              .update({ display_name: name, phone })
              .eq("id", user.id);
            if (error) toast.error(error.message);
            else {
              qc.invalidateQueries({ queryKey: ["profile"] });
              toast.success("Profile updated");
              setEditing(false);
            }
          }}
        >
          <label>
            Display name
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            Mobile number
            <Input
              value={phone}
              pattern="[6-9][0-9]{9}"
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <Button type="submit">Save profile</Button>
        </form>
      )}
      <section className="account-section">
        <h2>Saved addresses</h2>
        {addresses.length ? (
          addresses.map((a) => (
            <div className="order-card mb-3" key={a.id}>
              <div>
                <h3>
                  <MapPin size={14} className="inline mr-2" />
                  {a.label} · {a.name}
                </h3>
                <p>
                  {a.address} · {a.pincode}
                </p>
                <p>{a.phone}</p>
              </div>
              <Button
                variant="ghost"
                onClick={async () => {
                  const { error } = await supabase.from("addresses").delete().eq("id", a.id);
                  if (error) toast.error(error.message);
                  else qc.invalidateQueries({ queryKey: ["addresses"] });
                }}
              >
                Remove
              </Button>
            </div>
          ))
        ) : (
          <p className="text-muted-foreground text-sm">
            Addresses you save at checkout will appear here.
          </p>
        )}
      </section>
      <section className="account-section">
        <h2>
          <Heart className="inline mr-2" size={19} />
          Your favourites
        </h2>
        <div className="featured-grid">
          {products
            .filter((p) => favs.some((f) => f.product_id === p.id))
            .map((p) => (
              <ProductCard product={p} key={p.id} />
            ))}
        </div>
        {!favs.length && (
          <p className="text-muted-foreground text-sm">Your saved products will appear here.</p>
        )}
      </section>
    </div>
  );
}
export const orderStatuses = [
  "Order Placed",
  "Order Confirmed",
  "Preparing",
  "Ready for Dispatch",
  "Out for Delivery",
  "Delivered",
];
function readItems(
  order: Order,
): { variant_id: string; name: string; pack_size: string; price: number; quantity: number }[] {
  return Array.isArray(order.items) ? (order.items as unknown as ReturnType<typeof readItems>) : [];
}
export function isOrderId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export function OrdersPage({ id }: { id?: string }) {
  const { user, add, settings } = useStore();
  const qc = useQueryClient();
  // Order numbers are UUIDs; anything else (such as /order/1) can never match and the database rejects it.
  const validId = !id || isOrderId(id);
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["orders", user?.id, id],
    enabled: !!user && validId,
    refetchInterval: id ? 15000 : false,
    queryFn: async () => {
      if (!user) return [];
      let q = supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (id) q = q.eq("id", id);
      const { data, error } = await q;
      if (error) {
        if (isMissingRelationError(error, "orders")) {
          console.warn("Orders table is unavailable; showing no order history.");
          return [];
        }
        throw error;
      }
      return data ?? [];
    },
  });
  if (!user)
    return (
      <div className="page-container empty-state">
        <Package />
        <h2>Your orders, all in one place</h2>
        <p>Sign in to track deliveries and reorder your favourites.</p>
        <Button asChild>
          <Link to="/auth">
            Sign in <ArrowRight />
          </Link>
        </Button>
      </div>
    );
  if (isLoading) return <div className="page-container">Loading your orders…</div>;
  const o = orders[0];
  if (id && !o)
    return (
      <div className="page-container empty-state">
        <Package />
        <h2>We couldn't find that order</h2>
        <p>Check the link, or open it from your order history.</p>
        <Button asChild>
          <Link to="/orders">View your orders</Link>
        </Button>
      </div>
    );
  if (id && o) {
    const items = readItems(o);
    const address = o.address as Record<string, string>;
    return (
      <div className="page-container">
        <h1 className="page-title">Order #{o.id.slice(0, 8).toUpperCase()}</h1>
        <p className="page-subtitle">
          {new Date(o.created_at).toLocaleString("en-IN")} · {o.payment_method.toUpperCase()} ·{" "}
          {o.payment_status}
        </p>
        <span className="status-label">{o.status}</span>
        <div className="cart-layout">
          <div>
            <div className="timeline">
              {orderStatuses.map((s, i) => (
                <div
                  className={`timeline-step ${i <= orderStatuses.indexOf(o.status) ? "complete" : ""}`}
                  key={s}
                >
                  <span className="timeline-dot" />
                  {s}
                </div>
              ))}
            </div>
            {items.map((item, i) => (
              <div className="cart-item" key={i}>
                <div>
                  <h3>{item.name}</h3>
                  <p>
                    {item.pack_size} × {item.quantity}
                  </p>
                </div>
                <strong>{money(item.price * item.quantity)}</strong>
              </div>
            ))}
            <section className="account-section">
              <h2>Delivery address</h2>
              <p className="text-sm">
                {address["name"]} · {address["phone"]}
              </p>
              <p className="text-sm mt-2">
                {address["address"]}, {address["pincode"]}
              </p>
            </section>
          </div>
          <aside className="bill-summary">
            <h2>Order summary</h2>
            <div className="bill-row">
              <span>Subtotal</span>
              {money(o.subtotal)}
            </div>
            <div className="bill-row">
              <span>Delivery</span>
              {money(o.delivery_fee)}
            </div>
            <div className="bill-row">
              <span>Discount</span>−{money(o.discount)}
            </div>
            <div className="bill-row total">
              <span>Total</span>
              {money(o.total)}
            </div>
            <Button
              variant="outline"
              className="w-full no-print mt-5"
              onClick={() => window.print()}
            >
              <Printer />
              Print receipt
            </Button>
            <Button
              className="w-full no-print mt-3"
              onClick={() => {
                items.forEach((item) => add(item.variant_id, item.quantity));
                toast.success("Items added to your basket");
              }}
            >
              <RotateCcw />
              Order again
            </Button>
            {(settings.cancellation_statuses ?? ["Order Placed", "Order Confirmed"]).includes(
              o.status,
            ) && (
              <Button
                variant="ghost"
                className="w-full no-print mt-3"
                onClick={async () => {
                  const { error } = await supabase.rpc("cancel_order", { _id: o.id });
                  if (error) toast.error(error.message);
                  else {
                    toast.success("Order cancelled");
                    qc.invalidateQueries({ queryKey: ["orders"] });
                  }
                }}
              >
                Cancel order
              </Button>
            )}
          </aside>
        </div>
      </div>
    );
  }
  return (
    <div className="page-container">
      <h1 className="page-title">Your orders</h1>
      <p className="page-subtitle">A little history of your everyday favourites.</p>
      {orders.length ? (
        <div className="order-list">
          {orders.map((o) => (
            <Link to="/order/$id" params={{ id: o.id }} className="order-card" key={o.id}>
              <div>
                <h3>Order #{o.id.slice(0, 8).toUpperCase()}</h3>
                <p>
                  {new Date(o.created_at).toLocaleDateString("en-IN")} · {readItems(o).length} items
                  · {money(o.total)}
                </p>
              </div>
              <div>
                <span className="status-label">{o.status}</span>
                <ArrowRight size={16} className="inline ml-3" />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <ShoppingBag />
          <h2>No orders yet</h2>
          <p>Your first basket is waiting to be filled.</p>
          <Button asChild>
            <Link to="/">Explore the store</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
