CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement text NOT NULL DEFAULT 'offer' CHECK (placement IN ('hero','offer')),
  eyebrow text NOT NULL DEFAULT '',
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  action_label text NOT NULL DEFAULT 'Shop now',
  category_id text REFERENCES public.categories(id) ON DELETE SET NULL,
  tone text NOT NULL DEFAULT 'yellow' CHECK (tone IN ('yellow','pink','blue')),
  image_url text,
  image_indexes integer[] NOT NULL DEFAULT '{}',
  position integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX banners_category_id_idx ON public.banners (category_id);
GRANT SELECT ON public.banners TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT ALL ON public.banners TO service_role;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_banners ON public.banners FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY admin_banners_insert ON public.banners FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY admin_banners_update ON public.banners FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY admin_banners_delete ON public.banners FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
INSERT INTO public.banners (placement, eyebrow, title, subtitle, action_label, category_id, tone, image_indexes, position) VALUES
  ('hero', 'FRESH FROM YOUR NEIGHBOURHOOD', E'MB Grocery.\nYour daily basket,\ndelivered fresh.', E'From kitchen staples to little cravings.\nEverything you need, right when you need it.', 'Shop fresh essentials', 'vegetables', 'yellow', '{}', 0),
  ('offer', 'THE EVERYDAY ESSENTIALS', 'Stock up. Stress less.', 'Atta, rice, dal & all things kitchen', 'Fill your pantry', 'atta', 'yellow', '{1,2}', 1),
  ('offer', 'GOOD MOOD FOOD', 'A little snack break?', 'Your favourites. Your happy place.', 'Find your favourites', 'chips', 'pink', '{8,9}', 2),
  ('offer', 'START YOUR DAY RIGHT', 'Mornings, made easy.', 'Fresh dairy, bread & breakfast', 'Shop breakfast', 'dairy', 'blue', '{3}', 3);