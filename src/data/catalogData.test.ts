import { describe, it, expect } from "vitest";
import { products, categories, cartTotals, defaultSettings } from "./catalogData";
describe("Grocery rules", () => {
  it("adds configured handling charges without duplicating delivery", () => {
    const totals = cartTotals({ "aashirvaad-1": 3 }, products, {
      ...defaultSettings,
      handling_fee: 8,
    });
    expect(totals.subtotal).toBe(717);
    expect(totals.delivery).toBe(8);
    expect(totals.total).toBe(725);
  });
  it("removing a variant does not remove a different pack size", () => {
    const totals = cartTotals({ "aashirvaad-1": 0, "aashirvaad-2": 2 }, products, defaultSettings);
    expect(totals.count).toBe(2);
    expect(totals.subtotal).toBe(116);
  });

  it("keeps 1kg, 5kg and 10kg atta as separate SKUs", () => {
    const p = products.find((p) => p.id === "aashirvaad");
    expect(p?.variants.map((v) => v.pack_size).sort()).toEqual(["1 kg", "10 kg", "5 kg"]);
    expect(new Set(p?.variants.map((v) => v.sku)).size).toBe(3);
  });
  it("calculates the 5kg atta price of 239 and MRP of 250", () => {
    const t = cartTotals({ "aashirvaad-1": 2 }, products, defaultSettings);
    expect(t.subtotal).toBe(478);
    expect(t.mrp).toBe(500);
  });
  it("defines eight grocery categories", () => {
    expect(categories.filter((c) => c.section === "Grocery & Kitchen")).toHaveLength(8);
  });
  it("does not present initial sample stock as actual inventory", () => {
    expect(products.every((p) => p.is_demo && p.variants.every((v) => v.stock === 0))).toBe(true);
  });
});
