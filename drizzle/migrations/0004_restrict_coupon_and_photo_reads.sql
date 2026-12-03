CREATE OR REPLACE FUNCTION public.validate_coupon(_code text)
RETURNS TABLE(code text, kind text, value numeric, minimum numeric, max_discount numeric)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.code, c.kind, c.value, c.minimum, c.max_discount
  FROM public.coupons c
  WHERE length(coalesce(_code, '')) BETWEEN 1 AND 64
    AND c.code = upper(_code)
    AND c.active
    AND (c.expires_at IS NULL OR c.expires_at > now())
    AND (c.usage_limit IS NULL OR c.used_count < c.usage_limit)
$$;

REVOKE EXECUTE ON FUNCTION public.validate_coupon(text) FROM public;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text) TO anon, authenticated, service_role;

ALTER POLICY coupons_read ON public.coupons
  TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
REVOKE SELECT ON public.coupons FROM anon;

ALTER POLICY product_images_read ON storage.objects
  TO authenticated
  USING (bucket_id = 'product-images' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));