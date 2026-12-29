import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { catalogQuery } from "@/lib/catalog-query";
import {
  cartTotals,
  type Banner,
  type Product,
  type Category,
  type StoreSettings,
} from "@/data/catalogData";
import type { Json } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { isMissingRelationError } from "@/lib/supabase-errors";
import type { HomeSettings } from "@/lib/home-settings";
interface Store {
  products: Product[];
  categories: Category[];
  banners: Banner[];
  settings: StoreSettings;
  homeSettings: HomeSettings;
  cart: Record<string, number>;
  add: (id: string, delta: number) => void;
  clear: () => void;
  user: User | null;
  location: string;
  setLocation: (s: string) => void;
  totals: ReturnType<typeof cartTotals>;
}
const Context = createContext<Store | null>(null);
type CartStorageError = { code: string; message: string; status?: number };
function reportCartStorageError(
  error: CartStorageError,
  missingTableNotified: { current: boolean },
) {
  const missingCartsTable = isMissingRelationError(error, "carts");
  if (missingCartsTable) {
    if (!missingTableNotified.current) {
      console.warn("The carts table is unavailable; using an in-memory cart.", error.message);
      toast.info("Cart saving is unavailable. Your cart will last for this session.");
      missingTableNotified.current = true;
    }
    return;
  }
  toast.error(error.message);
}
export function GroceryProvider({ children }: { children: ReactNode }) {
  const { data } = useSuspenseQuery(catalogQuery);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [user, setUser] = useState<User | null>(null);
  const [location, setLocation] = useState("Lasudia Mori, Indore");
  const missingCartTableNotified = useRef(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(({ data }) => {
      if (alive) setUser(data.user);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") {
        setUser(session?.user ?? null);
        return;
      }
      if (!["SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
      setUser(session?.user ?? null);
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
      else setCart({});
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, [router, queryClient]);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    // Promise.resolve(...) turns Supabase's PromiseLike builder into a real Promise so .catch exists.
    void Promise.resolve(
      supabase.from("carts").select("items").eq("user_id", user.id).maybeSingle(),
    )
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) {
          reportCartStorageError(error, missingCartTableNotified);
          return;
        }
        if (data?.items && typeof data.items === "object" && !Array.isArray(data.items))
          setCart(data.items as Record<string, number>);
      })
      .catch((error: unknown) => {
        if (alive)
          toast.error(error instanceof Error ? error.message : "Could not load your saved cart.");
      });
    return () => {
      alive = false;
    };
  }, [user]);
  const save = (next: Record<string, number>) => {
    setCart(next);
    if (user)
      void Promise.resolve(supabase.from("carts").upsert({ user_id: user.id, items: next as Json }))
        .then(({ error }) => {
          if (error) reportCartStorageError(error, missingCartTableNotified);
        })
        .catch((error: unknown) => {
          toast.error(error instanceof Error ? error.message : "Could not save your cart.");
        });
  };
  const add = (id: string, delta: number) => {
    const p = data.products.find((p) => p.variants.some((v) => v.id === id));
    const v = p?.variants.find((v) => v.id === id);
    if (!p || !v) return;
    const quantity = Math.max(0, (cart[id] ?? 0) + delta);
    if (!p.is_demo && quantity > v.stock) {
      toast.error("Not enough stock available");
      return;
    }
    const next = { ...cart };
    if (quantity) next[id] = quantity;
    else delete next[id];
    save(next);
  };
  return (
    <Context.Provider
      value={{
        ...data,
        cart,
        add,
        clear: () => save({}),
        user,
        location,
        setLocation,
        totals: cartTotals(cart, data.products, data.settings),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const c = useContext(Context);
  if (!c) throw new Error("Grocery store is unavailable");
  return c;
}