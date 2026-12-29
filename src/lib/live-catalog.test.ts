import { describe, expect, it } from "vitest";
import { adaptLiveCatalog } from "./live-catalog";

describe("live catalog adapter", () => {
  it("maps live table rows into the shared storefront model", () => {
    const categoryId = "10000000-0000-4000-8000-000000000001";
    const productId = "20000000-0000-4000-8000-000000000001";
    const variantId = "30000000-0000-4000-8000-000000000001";
    const catalog = adaptLiveCatalog({
      categories: [
        {
          id: categoryId,
          name: "Vegetables & Fruits",
          slug: "vegetables",
          sort_order: 0,
          position: 0,
        },
      ],
      products: [
        {
          id: productId,
          name: "Fresh Tomato & Broccoli",
          description: "Fresh produce",
          price: 39,
          mrp: 50,
          unit: "500 g",
          stock: 0,
          category_id: categoryId,
          image_url: null,
          is_active: true,
        },
        {
          id: "20000000-0000-4000-8000-000000000099",
          name: "Verified live apple",
          description: null,
          price: 80,
          mrp: null,
          unit: "1 kg",
          stock: 5,
          category_id: categoryId,
          image_url: null,
          is_active: true,
        },
      ],
      variants: [
        {
          id: variantId,
          product_id: productId,
          label: "500 g",
          price: 39,
          mrp: 50,
          stock: 0,
          sku: null,
        },
      ],
      banners: [
        {
          id: "40000000-0000-4000-8000-000000000001",
          title: "Fresh today",
          subtitle: null,
          image_url: null,
          link: `/category/${categoryId}`,
          sort_order: 0,
          is_active: true,
        },
      ],
      settings: {
        store_name: "MB Grocery",
        phone: null,
        address: "Indore",
        delivery_fee: 25,
        free_delivery_above: 499,
        is_open: false,
      },
    });

    expect(catalog.categories[0]).toMatchObject({
      id: categoryId,
      slug: "vegetables",
      section: "Grocery & Kitchen",
      visible: true,
    });
    expect(catalog.products[0]).toMatchObject({
      id: productId,
      category_id: categoryId,
      active: true,
      is_demo: false, // it has a real variant row; its name matching a sample no longer matters
      variants: [
        {
          id: variantId,
          pack_size: "500 g",
          price: 39,
          mrp: 50,
          stock: 0,
          sku: variantId,
        },
      ],
    });
    // no variant rows but a price (80): sold as a single pack, so it is NOT a sample
    expect(catalog.products[1]).toMatchObject({
      is_demo: false,
      variants: [
        {
          pack_size: "1 kg",
          price: 80,
          mrp: 80,
          stock: 5,
        },
      ],
    });
    expect(catalog.banners[0]).toMatchObject({
      placement: "hero",
      category_id: categoryId,
      active: true,
    });
    expect(catalog.settings).toMatchObject({
      name: "MB Grocery",
      delivery_fee: 25,
      free_delivery_above: 499,
      accepting_orders: false,
    });
  });

  it("hides zero-price products and never flags real products as samples by name", () => {
    const categoryId = "10000000-0000-4000-8000-000000000001";
    const base = {
      description: null,
      mrp: null,
      unit: "1 kg",
      stock: 5,
      category_id: categoryId,
      image_url: null,
      is_active: true,
    };
    const catalog = adaptLiveCatalog({
      categories: [
        { id: categoryId, name: "Atta, Rice & Dal", slug: "atta", sort_order: 0, position: 0 },
      ],
      products: [
        { ...base, id: "20000000-0000-4000-8000-000000000010", name: "Sample Atta 5kg", price: 0 },
        {
          ...base,
          id: "20000000-0000-4000-8000-000000000011",
          name: "Aashirvaad Shudh Chakki Atta",
          price: 239,
        },
      ],
      variants: [
        {
          id: "30000000-0000-4000-8000-000000000011",
          product_id: "20000000-0000-4000-8000-000000000011",
          label: "5 kg",
          price: 239,
          mrp: 260,
          stock: 5,
          sku: null,
        },
      ],
      banners: [],
      settings: null,
    });

    // price 0 and no variant rows: hidden from customers, flagged as sample
    expect(catalog.products[0]).toMatchObject({ active: false, is_demo: true });
    // a real product that shares a name with a built-in sample stays orderable
    expect(catalog.products[1]).toMatchObject({ active: true, is_demo: false });
  });

  it("reads the optional store settings columns and keeps defaults when they are missing", () => {
    const base = {
      store_name: "MB Grocery",
      phone: "9999999999",
      address: "Lasudia Mori, Indore",
      delivery_fee: 25,
      free_delivery_above: 199,
      is_open: true,
    };
    const withColumns = adaptLiveCatalog({
      categories: [],
      products: [],
      variants: [],
      banners: [],
      settings: {
        ...base,
        eta: 21,
        minimum_order: 149,
        handling_fee: 5,
        serviceable_pincodes: ["452010", "452016"],
        cancellation_statuses: ["Order Placed"],
      },
    });
    expect(withColumns.settings).toMatchObject({
      accepting_orders: true,
      eta: 21,
      minimum_order: 149,
      handling_fee: 5,
      serviceable_pincodes: ["452010", "452016"],
      cancellation_statuses: ["Order Placed"],
      store_address: "Lasudia Mori, Indore",
    });

    const withoutColumns = adaptLiveCatalog({
      categories: [],
      products: [],
      variants: [],
      banners: [],
      settings: base,
    });
    expect(withoutColumns.settings).toMatchObject({ accepting_orders: true, eta: 11 });
  });
});