ALTER TABLE public.store_settings ADD CONSTRAINT store_fees_valid CHECK(delivery_fee>=0 AND handling_fee>=0 AND minimum_order>=0 AND free_delivery_above>=0 AND eta>0);
ALTER TABLE public.coupons ADD CONSTRAINT coupon_limits_valid CHECK(minimum>=0 AND max_discount>=0 AND (usage_limit IS NULL OR usage_limit>0) AND used_count>=0);
CREATE OR REPLACE FUNCTION public.place_order(_items jsonb,_address jsonb,_coupon text DEFAULT '') RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.store_settings; v record; entry record; subtotal numeric:=0; discount numeric:=0; fee numeric:=0; items jsonb:='[]'; c public.coupons; oid uuid; qty integer;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Please sign in to checkout'; END IF;
SELECT * INTO s FROM public.store_settings WHERE id=1;
IF NOT s.accepting_orders THEN RAISE EXCEPTION 'The store is not accepting orders yet'; END IF;
IF NOT coalesce(_address->>'pincode'=ANY(s.serviceable_pincodes),false) THEN RAISE EXCEPTION 'This pincode is outside our delivery area'; END IF;
IF length(coalesce(_address->>'name',''))<2 OR coalesce(_address->>'phone','') !~ '^[6-9][0-9]{9}$' OR length(coalesce(_address->>'address',''))<10 THEN RAISE EXCEPTION 'Enter a valid name, Indian mobile number and address'; END IF;
IF coalesce(jsonb_typeof(_items),'')<>'object' OR _items='{}' THEN RAISE EXCEPTION 'Your cart is empty'; END IF;
FOR entry IN SELECT * FROM jsonb_each_text(_items) ORDER BY key LOOP
qty:=entry.value::integer; IF qty<1 OR qty>100 THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
SELECT vr.*,p.name,p.is_demo,p.active INTO v FROM public.variants vr JOIN public.products p ON p.id=vr.product_id WHERE vr.id=entry.key FOR UPDATE OF vr;
IF NOT FOUND OR NOT v.active OR v.is_demo THEN RAISE EXCEPTION 'A product is not available for ordering'; END IF;
IF v.stock<qty THEN RAISE EXCEPTION 'Not enough stock for %',v.name; END IF;
UPDATE public.variants SET stock=stock-qty WHERE id=v.id;
subtotal:=subtotal+v.price*qty;
items:=items||jsonb_build_object('variant_id',v.id,'product_id',v.product_id,'name',v.name,'pack_size',v.pack_size,'price',v.price,'quantity',qty);
END LOOP;
IF subtotal<s.minimum_order THEN RAISE EXCEPTION 'Minimum order value is %',s.minimum_order; END IF;
IF _coupon<>'' THEN
SELECT * INTO c FROM public.coupons WHERE code=upper(_coupon) AND active AND (expires_at IS NULL OR expires_at>now()) FOR UPDATE;
IF NOT FOUND OR subtotal<c.minimum OR (c.usage_limit IS NOT NULL AND c.used_count>=c.usage_limit) THEN RAISE EXCEPTION 'Coupon is invalid, expired or fully used'; END IF;
discount:=least(subtotal,c.max_discount,CASE WHEN c.kind='fixed' THEN c.value ELSE subtotal*c.value/100 END);
UPDATE public.coupons SET used_count=used_count+1 WHERE code=c.code;
END IF;
fee:=(CASE WHEN subtotal>=s.free_delivery_above THEN 0 ELSE s.delivery_fee END)+s.handling_fee;
INSERT INTO public.orders(user_id,items,subtotal,discount,delivery_fee,total,address,coupon_code) VALUES(auth.uid(),items,subtotal,discount,fee,subtotal-discount+fee,_address,upper(_coupon)) RETURNING id INTO oid;
DELETE FROM public.carts WHERE user_id=auth.uid(); RETURN oid;
END $$;
CREATE OR REPLACE FUNCTION public.cancel_order(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE o public.orders; statuses text[]; BEGIN SELECT cancellation_statuses INTO statuses FROM public.store_settings WHERE id=1; SELECT * INTO o FROM public.orders WHERE id=_id AND user_id=auth.uid() FOR UPDATE; IF NOT FOUND OR NOT(o.status=ANY(statuses)) OR o.status IN ('Delivered','Cancelled') THEN RAISE EXCEPTION 'This order can no longer be cancelled'; END IF; UPDATE public.orders SET status='Cancelled' WHERE id=o.id; END $$;