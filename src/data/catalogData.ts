import p0 from "@/assets/products/0.jpg";
import p1 from "@/assets/products/1.jpg";
import p2 from "@/assets/products/2.jpg";
import p3 from "@/assets/products/3.jpg";
import p4 from "@/assets/products/4.jpg";
import p5 from "@/assets/products/5.jpg";
import p6 from "@/assets/products/6.jpg";
import p7 from "@/assets/products/7.jpg";
import p8 from "@/assets/products/8.jpg";
import p9 from "@/assets/products/9.jpg";
import p10 from "@/assets/products/10.jpg";
import p11 from "@/assets/products/11.jpg";
import p12 from "@/assets/products/12.jpg";
import p13 from "@/assets/products/13.jpg";
import p14 from "@/assets/products/14.jpg";
import p15 from "@/assets/products/15.jpg";
import p16 from "@/assets/products/16.jpg";
import p17 from "@/assets/products/17.jpg";
import p18 from "@/assets/products/18.jpg";
import p19 from "@/assets/products/19.jpg";
import p20 from "@/assets/products/20.jpg";
import p21 from "@/assets/products/21.jpg";
import p22 from "@/assets/products/22.jpg";
import p23 from "@/assets/products/23.jpg";
import p24 from "@/assets/products/24.jpg";
import p25 from "@/assets/products/25.jpg";
import p26 from "@/assets/products/26.jpg";
import p27 from "@/assets/products/27.jpg";
export const productImages = [
  p0,
  p1,
  p2,
  p3,
  p4,
  p5,
  p6,
  p7,
  p8,
  p9,
  p10,
  p11,
  p12,
  p13,
  p14,
  p15,
  p16,
  p17,
  p18,
  p19,
  p20,
  p21,
  p22,
  p23,
  p24,
  p25,
  p26,
  p27,
];
export interface Category {
  id: string;
  slug?: string;
  name: string;
  section: string;
  image_index: number;
  subcategories: string[];
  position: number;
  visible: boolean;
  collage_images?: string[];
}
export interface Variant {
  id: string;
  product_id: string;
  pack_size: string;
  price: number;
  mrp: number;
  stock: number;
  sku: string;
}
export interface Product {
  id: string;
  name: string;
  brand: string;
  category_id: string;
  subcategory: string;
  description: string;
  image_index: number;
  image_url: string | null;
  gallery_images?: string[];
  tag: string;
  specifications: Record<string, string>;
  is_veg: boolean;
  featured: boolean;
  is_demo: boolean;
  active: boolean;
  variants: Variant[];
}
export interface Banner {
  id: string;
  link?: string | null;
  placement: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  action_label: string;
  category_id: string | null;
  tone: string;
  image_url: string | null;
  image_indexes: number[];
  position: number;
  active: boolean;
}
export interface StoreSettings {
  id: number;
  name: string;
  eta: number;
  delivery_fee: number;
  free_delivery_above: number;
  minimum_order: number;
  replacement_policy: string;
  serviceable_pincodes: string[];
  contact_number: string;
  accepting_orders: boolean;
  handling_fee?: number;
  cancellation_statuses?: string[];
  opening_hours?: string;
  store_address?: string;
}
const categoryRows: [string, string, string, number, string[]][] = [
  [
    "vegetables",
    "Vegetables & Fruits",
    "Grocery & Kitchen",
    0,
    ["Fresh Vegetables", "Fresh Fruits", "Leafy Vegetables", "Seasonal Fruits", "Herbs"],
  ],
  [
    "atta",
    "Atta, Rice & Dal",
    "Grocery & Kitchen",
    1,
    [
      "Atta",
      "Rice",
      "Dal",
      "Besan, Sooji & Maida",
      "Rajma, Chhole & Others",
      "Millet & Other Flours",
      "Organic",
    ],
  ],
  [
    "oil",
    "Oil, Ghee & Masala",
    "Grocery & Kitchen",
    2,
    ["Cooking Oil", "Ghee", "Butter", "Whole Spices", "Powdered Spices", "Masala Mixes"],
  ],
  [
    "dairy",
    "Dairy, Bread & Eggs",
    "Grocery & Kitchen",
    3,
    ["Milk", "Curd", "Paneer", "Butter", "Cheese", "Bread", "Eggs"],
  ],
  [
    "bakery",
    "Bakery & Biscuits",
    "Grocery & Kitchen",
    4,
    ["Biscuits", "Cookies", "Cakes", "Rusk", "Bakery Snacks"],
  ],
  [
    "dry-fruits",
    "Dry Fruits & Cereals",
    "Grocery & Kitchen",
    5,
    ["Almonds", "Cashews", "Raisins", "Dates", "Breakfast Cereals", "Oats", "Muesli"],
  ],
  [
    "meat",
    "Chicken, Meat & Fish",
    "Grocery & Kitchen",
    6,
    ["Chicken", "Mutton", "Fish", "Seafood"],
  ],
  [
    "kitchen",
    "Kitchenware & Appliances",
    "Grocery & Kitchen",
    7,
    ["Bottles", "Cookware", "Mixer Appliances", "Kitchen Tools", "Storage Containers"],
  ],
  [
    "chips",
    "Chips & Namkeen",
    "Snacks & Drinks",
    8,
    ["Chips", "Namkeen", "Bhujia", "Popcorn", "Traditional Snacks"],
  ],
  [
    "chocolate",
    "Sweets & Chocolates",
    "Snacks & Drinks",
    9,
    ["Chocolates", "Indian Sweets", "Candies", "Wafers"],
  ],
  [
    "drinks",
    "Drinks & Juices",
    "Snacks & Drinks",
    10,
    ["Soft Drinks", "Fruit Juices", "Energy Drinks", "Water", "Cold Beverages"],
  ],
  [
    "tea",
    "Tea, Coffee & Milk Drinks",
    "Snacks & Drinks",
    11,
    ["Tea", "Coffee", "Milk Drinks", "Health Drinks"],
  ],
  [
    "instant",
    "Instant Food",
    "Snacks & Drinks",
    12,
    ["Noodles", "Pasta", "Instant Meals", "Ready-to-Cook"],
  ],
  [
    "sauces",
    "Sauces & Spreads",
    "Snacks & Drinks",
    13,
    ["Ketchup", "Mayonnaise", "Jam", "Peanut Butter", "Sauces"],
  ],
  ["paan", "Paan Corner", "Snacks & Drinks", 14, ["Mouth Fresheners", "Saunf"]],
  [
    "icecream",
    "Ice Creams & More",
    "Snacks & Drinks",
    15,
    ["Ice Cream", "Frozen Desserts", "Frozen Foods"],
  ],
  ["body", "Bath & Body", "Beauty & Personal Care", 16, ["Soap", "Body Wash", "Body Lotion"]],
  [
    "hair",
    "Hair",
    "Beauty & Personal Care",
    17,
    ["Hair Oil", "Shampoo", "Conditioner", "Hair Color"],
  ],
  [
    "skin",
    "Skin & Face",
    "Beauty & Personal Care",
    18,
    ["Face Wash", "Moisturizer", "Sunscreen", "Face Cream"],
  ],
  [
    "beauty",
    "Beauty & Cosmetics",
    "Beauty & Personal Care",
    19,
    ["Makeup", "Lipstick", "Foundation", "Brushes"],
  ],
  [
    "hygiene",
    "Feminine Hygiene",
    "Beauty & Personal Care",
    20,
    ["Sanitary Pads", "Hygiene Products"],
  ],
  [
    "baby",
    "Baby Care",
    "Beauty & Personal Care",
    21,
    ["Diapers", "Baby Wipes", "Baby Lotion", "Baby Food"],
  ],
  ["health", "Health & Pharma", "Beauty & Personal Care", 22, ["Personal Care", "First Aid"]],
  ["wellness", "Sexual Wellness", "Beauty & Personal Care", 23, ["Condoms", "Personal Lubricants"]],
  [
    "home",
    "Home & Lifestyle",
    "Household Essentials",
    24,
    ["Home Decor", "Storage", "Cleaning Accessories"],
  ],
  [
    "cleaners",
    "Cleaners & Repellents",
    "Household Essentials",
    25,
    ["Detergents", "Dishwashing", "Floor Cleaners", "Mosquito Repellents"],
  ],
  [
    "electronics",
    "Electronics",
    "Household Essentials",
    26,
    ["Household Electronics", "Batteries", "Accessories"],
  ],
  [
    "stationery",
    "Stationery & Games",
    "Household Essentials",
    27,
    ["Pens", "Notebooks", "Art Supplies", "Board Games"],
  ],
];
export const categories: Category[] = categoryRows.map(
  ([id, name, section, image_index, subcategories], position) => ({
    id,
    name,
    section,
    image_index,
    subcategories,
    position,
    visible: true,
  }),
);
const rows: [string, string, string, number, string, number, number, string][] = [
  ["tomatoes", "Fresh Tomato & Broccoli", "Farm fresh", 0, "500 g", 39, 50, "Freshly picked"],
  ["aashirvaad", "Aashirvaad Shudh Chakki Atta", "Aashirvaad", 1, "5 kg", 239, 250, "No Maida"],
  ["fortune", "Fortune Sunflower Oil", "Fortune", 2, "1 litre", 149, 175, "Kitchen essential"],
  ["amul", "Amul Taaza Milk & Bread", "Amul", 3, "500 ml + 400 g", 60, 65, "Everyday fresh"],
  [
    "goodday",
    "Britannia Good Day Cashew Cookies",
    "Britannia",
    4,
    "200 g",
    35,
    40,
    "Tea-time favourite",
  ],
  ["nuts", "Premium Almonds & Cashews", "MB Select", 5, "200 g", 199, 249, "Premium quality"],
  ["chicken", "Fresh Chicken Curry Cut", "Fresh meat", 6, "500 g", 169, 199, "Fresh cut"],
  ["pot", "Prestige Stainless Steel Cookware", "Prestige", 7, "1 piece", 699, 899, "Made to last"],
  ["lays", "Lay’s Classic Salted Potato Chips", "Lay’s", 8, "52 g", 20, 20, "Crispy & delicious"],
  ["cadbury", "Cadbury Dairy Milk Chocolate", "Cadbury", 9, "45 g", 45, 50, "A little happiness"],
  ["tropicana", "Tropicana Orange Juice", "Tropicana", 10, "1 litre", 110, 130, "Fruit goodness"],
  ["tata", "Tata Tea Premium", "Tata Tea", 11, "250 g", 135, 150, "Rich & refreshing"],
  ["maggi", "Maggi 2-Minute Masala Noodles", "Maggi", 12, "280 g", 56, 60, "A classic favourite"],
  ["kissan", "Kissan Fresh Tomato Ketchup", "Kissan", 13, "500 g", 99, 115, "Made with tomatoes"],
  ["fennel", "Fennel Mouth Freshener", "MB Select", 14, "100 g", 65, 80, "Fresh finish"],
  ["vanilla", "Amul Vanilla Ice Cream", "Amul", 15, "1 litre", 180, 200, "Creamy & classic"],
];
export const products: Product[] = rows.map(
  ([id, name, brand, image_index, pack_size, price, mrp, tag]) => ({
    id,
    name,
    brand,
    image_index,
    category_id: categories[image_index]?.id ?? "vegetables",
    subcategory: categories[image_index]?.subcategories[0] ?? "",
    description: `${name}. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.`,
    image_url: null,
    tag,
    specifications: { Brand: brand, "Pack size": pack_size, "Country of origin": "India" },
    is_veg: image_index !== 6,
    featured: [0, 1, 2, 3, 4, 8, 9, 12].includes(image_index),
    is_demo: true,
    active: true,
    variants: [
      {
        id: `${id}-1`,
        product_id: id,
        pack_size,
        price,
        mrp,
        stock: 0,
        sku: `MB-${id.toUpperCase()}-1`,
      },
    ],
  }),
);
const atta = products.find((p) => p.id === "aashirvaad");
if (atta)
  atta.variants.push(
    {
      id: "aashirvaad-2",
      product_id: "aashirvaad",
      pack_size: "1 kg",
      price: 58,
      mrp: 65,
      stock: 0,
      sku: "MB-ATTA-1KG",
    },
    {
      id: "aashirvaad-3",
      product_id: "aashirvaad",
      pack_size: "10 kg",
      price: 459,
      mrp: 490,
      stock: 0,
      sku: "MB-ATTA-10KG",
    },
  );
export const defaultSettings: StoreSettings = {
  id: 1,
  name: "MB Grocery",
  eta: 11,
  delivery_fee: 25,
  free_delivery_above: 499,
  minimum_order: 99,
  replacement_policy: "72 hours only replacement",
  serviceable_pincodes: ["452010"],
  contact_number: "",
  accepting_orders: false,
};
export const money = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export function cartTotals(
  items: Record<string, number>,
  catalog: Product[],
  settings: StoreSettings,
  discount = 0,
) {
  let subtotal = 0,
    mrp = 0,
    count = 0;
  for (const p of catalog)
    for (const v of p.variants) {
      const q = items[v.id] ?? 0;
      subtotal += v.price * q;
      mrp += v.mrp * q;
      count += q;
    }
  const delivery =
    count === 0
      ? 0
      : (subtotal >= settings.free_delivery_above ? 0 : settings.delivery_fee) +
        (settings.handling_fee ?? 0);
  return {
    subtotal,
    mrp,
    count,
    delivery,
    discount,
    total: Math.max(0, subtotal - discount) + delivery,
    savings: mrp - subtotal + discount,
  };
}