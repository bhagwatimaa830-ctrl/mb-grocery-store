-- Seed data for the live schema reported from information_schema.
-- Run after the tables and their defaults/constraints exist.
-- Sample inventory stays unavailable for checkout (zero stock; store closed).

BEGIN;

-- This schema has UUID IDs and no reported singleton constraint for settings.
-- Insert one settings row only when the table is empty; preserve existing settings.
INSERT INTO public.store_settings (
  store_name,
  phone,
  address,
  delivery_fee,
  free_delivery_above,
  is_open
)
SELECT
  'MB Grocery',
  NULL,
  'Lasudia Mori, Indore',
  25,
  499,
  false
WHERE NOT EXISTS (SELECT 1 FROM public.store_settings)
ON CONFLICT DO NOTHING;

INSERT INTO public.categories (
  id,
  name,
  slug,
  sort_order,
  position
) VALUES
  ('10000000-0000-4000-8000-000000000001'::uuid, 'Vegetables & Fruits', 'vegetables', 0, 0),
  ('10000000-0000-4000-8000-000000000002'::uuid, 'Atta, Rice & Dal', 'atta', 1, 1),
  ('10000000-0000-4000-8000-000000000003'::uuid, 'Oil, Ghee & Masala', 'oil', 2, 2),
  ('10000000-0000-4000-8000-000000000004'::uuid, 'Dairy, Bread & Eggs', 'dairy', 3, 3),
  ('10000000-0000-4000-8000-000000000005'::uuid, 'Bakery & Biscuits', 'bakery', 4, 4),
  ('10000000-0000-4000-8000-000000000006'::uuid, 'Dry Fruits & Cereals', 'dry-fruits', 5, 5),
  ('10000000-0000-4000-8000-000000000007'::uuid, 'Chicken, Meat & Fish', 'meat', 6, 6),
  ('10000000-0000-4000-8000-000000000008'::uuid, 'Kitchenware & Appliances', 'kitchen', 7, 7),
  ('10000000-0000-4000-8000-000000000009'::uuid, 'Chips & Namkeen', 'chips', 8, 8),
  ('10000000-0000-4000-8000-000000000010'::uuid, 'Sweets & Chocolates', 'chocolate', 9, 9),
  ('10000000-0000-4000-8000-000000000011'::uuid, 'Drinks & Juices', 'drinks', 10, 10),
  ('10000000-0000-4000-8000-000000000012'::uuid, 'Tea, Coffee & Milk Drinks', 'tea', 11, 11),
  ('10000000-0000-4000-8000-000000000013'::uuid, 'Instant Food', 'instant', 12, 12),
  ('10000000-0000-4000-8000-000000000014'::uuid, 'Sauces & Spreads', 'sauces', 13, 13),
  ('10000000-0000-4000-8000-000000000015'::uuid, 'Paan Corner', 'paan', 14, 14),
  ('10000000-0000-4000-8000-000000000016'::uuid, 'Ice Creams & More', 'icecream', 15, 15),
  ('10000000-0000-4000-8000-000000000017'::uuid, 'Bath & Body', 'body', 16, 16),
  ('10000000-0000-4000-8000-000000000018'::uuid, 'Hair', 'hair', 17, 17),
  ('10000000-0000-4000-8000-000000000019'::uuid, 'Skin & Face', 'skin', 18, 18),
  ('10000000-0000-4000-8000-000000000020'::uuid, 'Beauty & Cosmetics', 'beauty', 19, 19),
  ('10000000-0000-4000-8000-000000000021'::uuid, 'Feminine Hygiene', 'hygiene', 20, 20),
  ('10000000-0000-4000-8000-000000000022'::uuid, 'Baby Care', 'baby', 21, 21),
  ('10000000-0000-4000-8000-000000000023'::uuid, 'Health & Pharma', 'health', 22, 22),
  ('10000000-0000-4000-8000-000000000024'::uuid, 'Sexual Wellness', 'wellness', 23, 23),
  ('10000000-0000-4000-8000-000000000025'::uuid, 'Home & Lifestyle', 'home', 24, 24),
  ('10000000-0000-4000-8000-000000000026'::uuid, 'Cleaners & Repellents', 'cleaners', 25, 25),
  ('10000000-0000-4000-8000-000000000027'::uuid, 'Electronics', 'electronics', 26, 26),
  ('10000000-0000-4000-8000-000000000028'::uuid, 'Stationery & Games', 'stationery', 27, 27)
ON CONFLICT DO NOTHING;

INSERT INTO public.products (
  id,
  name,
  description,
  price,
  mrp,
  unit,
  stock,
  category_id,
  image_url,
  is_active
) VALUES
  ('20000000-0000-4000-8000-000000000001'::uuid, 'Fresh Tomato & Broccoli', 'Fresh Tomato & Broccoli. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 39, 50, '500 g', 0, '10000000-0000-4000-8000-000000000001'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000002'::uuid, 'Aashirvaad Shudh Chakki Atta', 'Aashirvaad Shudh Chakki Atta. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 239, 250, '5 kg', 0, '10000000-0000-4000-8000-000000000002'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000003'::uuid, 'Fortune Sunflower Oil', 'Fortune Sunflower Oil. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 149, 175, '1 litre', 0, '10000000-0000-4000-8000-000000000003'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000004'::uuid, 'Amul Taaza Milk & Bread', 'Amul Taaza Milk & Bread. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 60, 65, '500 ml + 400 g', 0, '10000000-0000-4000-8000-000000000004'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000005'::uuid, 'Britannia Good Day Cashew Cookies', 'Britannia Good Day Cashew Cookies. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 35, 40, '200 g', 0, '10000000-0000-4000-8000-000000000005'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000006'::uuid, 'Premium Almonds & Cashews', 'Premium Almonds & Cashews. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 199, 249, '200 g', 0, '10000000-0000-4000-8000-000000000006'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000007'::uuid, 'Fresh Chicken Curry Cut', 'Fresh Chicken Curry Cut. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 169, 199, '500 g', 0, '10000000-0000-4000-8000-000000000007'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000008'::uuid, 'Prestige Stainless Steel Cookware', 'Prestige Stainless Steel Cookware. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 699, 899, '1 piece', 0, '10000000-0000-4000-8000-000000000008'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000009'::uuid, 'Lay’s Classic Salted Potato Chips', 'Lay’s Classic Salted Potato Chips. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 20, 20, '52 g', 0, '10000000-0000-4000-8000-000000000009'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000010'::uuid, 'Cadbury Dairy Milk Chocolate', 'Cadbury Dairy Milk Chocolate. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 45, 50, '45 g', 0, '10000000-0000-4000-8000-000000000010'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000011'::uuid, 'Tropicana Orange Juice', 'Tropicana Orange Juice. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 110, 130, '1 litre', 0, '10000000-0000-4000-8000-000000000011'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000012'::uuid, 'Tata Tea Premium', 'Tata Tea Premium. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 135, 150, '250 g', 0, '10000000-0000-4000-8000-000000000012'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000013'::uuid, 'Maggi 2-Minute Masala Noodles', 'Maggi 2-Minute Masala Noodles. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 56, 60, '280 g', 0, '10000000-0000-4000-8000-000000000013'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000014'::uuid, 'Kissan Fresh Tomato Ketchup', 'Kissan Fresh Tomato Ketchup. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 99, 115, '500 g', 0, '10000000-0000-4000-8000-000000000014'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000015'::uuid, 'Fennel Mouth Freshener', 'Fennel Mouth Freshener. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 65, 80, '100 g', 0, '10000000-0000-4000-8000-000000000015'::uuid, NULL, true),
  ('20000000-0000-4000-8000-000000000016'::uuid, 'Amul Vanilla Ice Cream', 'Amul Vanilla Ice Cream. Carefully selected for your everyday basket. Store in a cool, dry place; follow the packaging for storage and ingredient information.', 180, 200, '1 litre', 0, '10000000-0000-4000-8000-000000000016'::uuid, NULL, true)
ON CONFLICT DO NOTHING;

INSERT INTO public.variants (
  id,
  product_id,
  label,
  price,
  mrp,
  stock,
  sku
) VALUES
  ('30000000-0000-4000-8000-000000000001'::uuid, '20000000-0000-4000-8000-000000000001'::uuid, '500 g', 39, 50, 0, 'MB-TOMATOES-1'),
  ('30000000-0000-4000-8000-000000000002'::uuid, '20000000-0000-4000-8000-000000000002'::uuid, '5 kg', 239, 250, 0, 'MB-AASHIRVAAD-1'),
  ('30000000-0000-4000-8000-000000000003'::uuid, '20000000-0000-4000-8000-000000000002'::uuid, '1 kg', 58, 65, 0, 'MB-ATTA-1KG'),
  ('30000000-0000-4000-8000-000000000004'::uuid, '20000000-0000-4000-8000-000000000002'::uuid, '10 kg', 459, 490, 0, 'MB-ATTA-10KG'),
  ('30000000-0000-4000-8000-000000000005'::uuid, '20000000-0000-4000-8000-000000000003'::uuid, '1 litre', 149, 175, 0, 'MB-FORTUNE-1'),
  ('30000000-0000-4000-8000-000000000006'::uuid, '20000000-0000-4000-8000-000000000004'::uuid, '500 ml + 400 g', 60, 65, 0, 'MB-AMUL-1'),
  ('30000000-0000-4000-8000-000000000007'::uuid, '20000000-0000-4000-8000-000000000005'::uuid, '200 g', 35, 40, 0, 'MB-GOODDAY-1'),
  ('30000000-0000-4000-8000-000000000008'::uuid, '20000000-0000-4000-8000-000000000006'::uuid, '200 g', 199, 249, 0, 'MB-NUTS-1'),
  ('30000000-0000-4000-8000-000000000009'::uuid, '20000000-0000-4000-8000-000000000007'::uuid, '500 g', 169, 199, 0, 'MB-CHICKEN-1'),
  ('30000000-0000-4000-8000-000000000010'::uuid, '20000000-0000-4000-8000-000000000008'::uuid, '1 piece', 699, 899, 0, 'MB-POT-1'),
  ('30000000-0000-4000-8000-000000000011'::uuid, '20000000-0000-4000-8000-000000000009'::uuid, '52 g', 20, 20, 0, 'MB-LAYS-1'),
  ('30000000-0000-4000-8000-000000000012'::uuid, '20000000-0000-4000-8000-000000000010'::uuid, '45 g', 45, 50, 0, 'MB-CADBURY-1'),
  ('30000000-0000-4000-8000-000000000013'::uuid, '20000000-0000-4000-8000-000000000011'::uuid, '1 litre', 110, 130, 0, 'MB-TROPICANA-1'),
  ('30000000-0000-4000-8000-000000000014'::uuid, '20000000-0000-4000-8000-000000000012'::uuid, '250 g', 135, 150, 0, 'MB-TATA-1'),
  ('30000000-0000-4000-8000-000000000015'::uuid, '20000000-0000-4000-8000-000000000013'::uuid, '280 g', 56, 60, 0, 'MB-MAGGI-1'),
  ('30000000-0000-4000-8000-000000000016'::uuid, '20000000-0000-4000-8000-000000000014'::uuid, '500 g', 99, 115, 0, 'MB-KISSAN-1'),
  ('30000000-0000-4000-8000-000000000017'::uuid, '20000000-0000-4000-8000-000000000015'::uuid, '100 g', 65, 80, 0, 'MB-FENNEL-1'),
  ('30000000-0000-4000-8000-000000000018'::uuid, '20000000-0000-4000-8000-000000000016'::uuid, '1 litre', 180, 200, 0, 'MB-VANILLA-1')
ON CONFLICT DO NOTHING;

INSERT INTO public.banners (
  id,
  title,
  subtitle,
  image_url,
  link,
  sort_order,
  is_active
) VALUES
  ('40000000-0000-4000-8000-000000000001'::uuid, E'MB Grocery.\nYour daily basket,\ndelivered fresh.', E'From kitchen staples to little cravings.\nEverything you need, right when you need it.', NULL, '/category/10000000-0000-4000-8000-000000000001', 0, true),
  ('40000000-0000-4000-8000-000000000002'::uuid, 'Stock up. Stress less.', 'Atta, rice, dal & all things kitchen', NULL, '/category/10000000-0000-4000-8000-000000000002', 1, true),
  ('40000000-0000-4000-8000-000000000003'::uuid, 'A little snack break?', 'Your favourites. Your happy place.', NULL, '/category/10000000-0000-4000-8000-000000000009', 2, true),
  ('40000000-0000-4000-8000-000000000004'::uuid, 'Mornings, made easy.', 'Fresh dairy, bread & breakfast', NULL, '/category/10000000-0000-4000-8000-000000000004', 3, true)
ON CONFLICT DO NOTHING;

COMMIT;
