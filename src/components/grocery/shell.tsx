import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ShoppingBag,
  Search,
  ChevronDown,
  MapPin,
  UserRound,
  House,
  Grid2X2,
  RotateCcw,
  ArrowRight,
  Truck,
  ShieldCheck,
  Leaf,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "./store";
import { money } from "@/data/catalogData";

export function GroceryShell({ children }: { children: ReactNode }) {
  const { settings, location, setLocation, totals, user } = useStore();
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState(location);
  const [query, setQuery] = useState("");
  const nav = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isHome = pathname === "/";

  return (
    <>
      <div className="top-strip">
        <span>
          <Truck size={13} /> Your neighbourhood store, now at your door.
        </span>
        <span>Made for Indore. Delivered with care.</span>
      </div>
      {!isHome && (
        <header className="main-header">
          <div className="header-inner">
            <Link to="/" className="brand">
              <span className="brand-icon">
                <ShoppingBag />
              </span>
              <span>
                MB<span className="brand-grocery"> Grocery</span>
                <small>MAA BHAGWATI GROCERY SHOP</small>
              </span>
            </Link>
            <div className="header-divider" />
            <Button variant="ghost" className="location-control" onClick={() => setOpen(true)}>
              <span>
                <strong>
                  Delivery in {settings?.eta ?? 11} minutes <ChevronDown size={15} />
                </strong>
                <small>
                  <MapPin size={12} />
                  {location}
                </small>
              </span>
            </Button>
            <form
              className="search-box"
              onSubmit={(e) => {
                e.preventDefault();
                nav({ to: "/search", search: { q: query } });
              }}
            >
              <Search size={20} />
              <input
                aria-label="Search products"
                placeholder={'Search "atta, dal, oil, chips and more"'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X />
                </Button>
              )}
            </form>
            <Button variant="ghost" asChild className="account-link">
              <Link to="/account">
                <UserRound />
                {user ? "Account" : "Login"}
              </Link>
            </Button>
            <Button asChild className="header-cart">
              <Link to="/cart">
                <ShoppingBag />
                {totals.count ? `${totals.count} items · ${money(totals.total)}` : "My Cart"}
              </Link>
            </Button>
          </div>
        </header>
      )}
      <main>{children}</main>
      <footer className="site-footer">
        <div className="benefits">
          <div>
            <Truck />
            <span>
              <strong>At your door, in minutes</strong>
              <small>Your daily essentials, without the wait.</small>
            </span>
          </div>
          <div>
            <Leaf />
            <span>
              <strong>Freshness comes first</strong>
              <small>Everyday quality you can count on.</small>
            </span>
          </div>
          <div>
            <ShieldCheck />
            <span>
              <strong>Your trusted local store</strong>
              <small>Serving our neighbourhood with care.</small>
            </span>
          </div>
        </div>
        <div className="footer-bottom">
          <span className="footer-brand">
            MB Grocery <small>Lasudia Mori, Indore</small>
          </span>
          <span>© {new Date().getFullYear()} Maa Bhagwati Grocery Shop</span>
          <span>Made with care, for your everyday.</span>
        </div>
      </footer>
      <nav className="mobile-nav">
        <Link to="/" className={pathname === "/" ? "active" : ""}>
          <House />
          Home
        </Link>
        <Link to="/orders">
          <RotateCcw />
          Order Again
        </Link>
        <Link to="/categories" className={pathname === "/categories" ? "active" : ""}>
          <Grid2X2 />
          Categories
        </Link>
        <Link to="/account">
          <UserRound />
          Account
        </Link>
      </nav>
      {totals.count > 0 && pathname != "/cart" && pathname != "/checkout" && (
        <Link className="floating-cart" to="/cart">
          <ShoppingBag />
          <span>
            {totals.count} items <small>{money(totals.total)}</small>
          </span>
          <strong>View cart</strong>
          <ArrowRight size={18} />
        </Link>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Where should we deliver?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground text-sm">
            Lasudia Mori, Indore · Delivery area 452010
          </p>
          <Input
            aria-label="Delivery location"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Enter your area or address"
          />
          <Button
            onClick={() => {
              if (address.trim()) {
                setLocation(address);
                setOpen(false);
              }
            }}
          >
            <MapPin />
            Confirm location
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}