import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Button } from "@/components/ui/button";
import { money } from "@/data/catalogData";
import type { Database } from "@/integrations/supabase/types";
type Order = Database["public"]["Tables"]["orders"]["Row"];
export function SalesReport({ orders }: { orders: Order[] }) {
  const [period, setPeriod] = useState(30);
  const cutoff = Date.now() - period * 86400000;
  const selected = orders.filter(
    (o) => new Date(o.created_at).getTime() >= cutoff && o.status !== "Cancelled",
  );
  const days = new Map<string, number>();
  for (let i = period - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    days.set(date, 0);
  }
  for (const o of selected) {
    const date = new Date(o.created_at).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    days.set(date, (days.get(date) ?? 0) + o.total);
  }
  const chart = Array.from(days, ([date, revenue]) => ({ date, revenue }));
  const items = new Map<string, { name: string; quantity: number; sales: number }>();
  for (const o of selected) {
    if (!Array.isArray(o.items)) continue;
    for (const value of o.items) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const name = String(value["name"] ?? "Product");
      const quantity = Number(value["quantity"] ?? 0);
      const price = Number(value["price"] ?? 0);
      const prev = items.get(name) ?? { name, quantity: 0, sales: 0 };
      items.set(name, {
        name,
        quantity: prev.quantity + quantity,
        sales: prev.sales + price * quantity,
      });
    }
  }
  return (
    <section className="sales-report">
      <div className="filter-bar">
        {[
          [1, "Today"],
          [7, "7 days"],
          [30, "30 days"],
        ].map(([n, label]) => (
          <Button
            key={n}
            variant={period === n ? "default" : "outline"}
            onClick={() => setPeriod(Number(n))}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="admin-metrics">
        <div className="metric">
          <small>Revenue in period</small>
          <strong>{money(selected.reduce((s, o) => s + o.total, 0))}</strong>
        </div>
        <div className="metric">
          <small>Orders in period</small>
          <strong>{selected.length}</strong>
        </div>
      </div>
      <div className="revenue-chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip />
            <Bar dataKey="revenue" fill="var(--primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <h3 className="text-lg font-bold my-5">Product sales</h3>
      <table className="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Units sold</th>
            <th>Revenue</th>
          </tr>
        </thead>
        <tbody>
          {Array.from(items.values())
            .sort((a, b) => b.sales - a.sales)
            .map((i) => (
              <tr key={i.name}>
                <td>{i.name}</td>
                <td>{i.quantity}</td>
                <td>{money(i.sales)}</td>
              </tr>
            ))}
        </tbody>
      </table>
      {!items.size && <p className="notice">No product sales in this period.</p>}
    </section>
  );
}
