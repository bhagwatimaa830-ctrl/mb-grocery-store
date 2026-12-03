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
      is_demo: true,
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
    expect(catalog.products[1]).toMatchObject({
      is_demo: true,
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
});
