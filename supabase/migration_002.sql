-- Run AFTER schema.sql. Adds fields the storefront uses + atomic order functions + the 8 starter products.
alter table products add column if not exists collection text, add column if not exists occasion text, add column if not exists best_seller boolean not null default false;
insert into categories(slug,name,sort_order) values ('sharara-sets','Sharara Sets',9),('kurta-sets','Kurta Sets',10),('festive-wear','Festive Wear',11),('wedding-wear','Wedding Wear',12) on conflict do nothing;

-- One atomic call: validates items & stock, prices from the DB (never the browser), applies coupon + shipping from settings.
create or replace function create_order(p_cust jsonb, p_items jsonb, p_coupon text, p_method text, p_user uuid default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare it jsonb; v product_variants; p products; sub numeric := 0; disc numeric := 0; ship numeric; fee numeric := 99; free numeric := 1999; oid uuid; num text; tot numeric; price numeric; q int;
begin
  if p_method not in ('razorpay','cod') then raise exception 'bad_method'; end if;
  select coalesce((value#>>'{}')::numeric,99) into fee from store_settings where key='shipping_fee';
  select coalesce((value#>>'{}')::numeric,1999) into free from store_settings where key='free_shipping_above';
  if p_method='cod' and not coalesce((select (value#>>'{}')::boolean from store_settings where key='cod_enabled'),false) then raise exception 'cod_disabled'; end if;
  insert into orders(user_id,name,email,phone,shipping_address,subtotal,total,payment_method,status)
    values (p_user,p_cust->>'name',p_cust->>'email',p_cust->>'phone',p_cust->'address',0,0,p_method,'PAYMENT_PENDING') returning id, order_number into oid, num;
  for it in select * from jsonb_array_elements(p_items) loop
    q := (it->>'qty')::int;
    select * into v from product_variants where product_id=(it->>'product_id')::uuid and size=it->>'size' and active order by stock desc limit 1;
    if not found or q < 1 or q > 10 or v.stock < q then raise exception 'unavailable'; end if;
    select * into p from products where id=v.product_id and active;
    if not found then raise exception 'unavailable'; end if;
    price := coalesce(v.price, p.sale_price, p.price); sub := sub + price*q;
    insert into order_items(order_id,variant_id,product_id,name,sku,size,color,qty,unit_price) values (oid,v.id,p.id,p.name,v.sku,v.size,v.color,q,price);
  end loop;
  if sub = 0 then raise exception 'empty'; end if;
  disc := case when coalesce(p_coupon,'') <> '' then coupon_discount(p_coupon, sub, p_user) else 0 end;
  ship := case when sub >= free then 0 else fee end; tot := sub - disc + ship;
  update orders set subtotal=sub, discount=disc, shipping_fee=ship, total=tot, coupon_code=case when disc > 0 then upper(p_coupon) end where id=oid;
  insert into order_status_history(order_id,status,note) values (oid,'PAYMENT_PENDING','Order created');
  return jsonb_build_object('order_id',oid,'order_number',num,'total',tot);
end $$;

create or replace function place_cod_order(p_order uuid) returns text
language plpgsql security definer set search_path=public as $$
declare i order_items; o orders;
begin
  select * into o from orders where id=p_order and payment_method='cod' for update;
  if not found then return 'not_found'; end if;
  if o.status <> 'PAYMENT_PENDING' then return 'already_done'; end if;
  for i in select * from order_items where order_id=p_order loop
    update product_variants set stock = stock - i.qty where id=i.variant_id and stock >= i.qty;
    if not found then raise exception 'out_of_stock'; end if;   -- rolls back every stock change above
    insert into inventory_movements(variant_id,delta,reason,order_id) values (i.variant_id,-i.qty,'sale',p_order);
  end loop;
  update orders set status='CONFIRMED' where id=p_order;
  insert into order_status_history(order_id,status,note) values (p_order,'CONFIRMED','Cash on delivery order placed');
  if o.coupon_code is not null then insert into coupon_usage(coupon_id,user_id,order_id) select id,o.user_id,p_order from coupons where upper(code)=upper(o.coupon_code); end if;
  return 'ok';
end $$;
revoke execute on function create_order(jsonb,jsonb,text,text,uuid), place_cod_order(uuid) from public, anon, authenticated;
grant execute on function create_order(jsonb,jsonb,text,text,uuid), place_cod_order(uuid) to service_role;

-- Starter products (edit freely later in the admin panel / table editor)
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('heritage-embroidered-lehenga','NK-001','Heritage Embroidered Lehenga',(select id from categories where name='Lehengas'),'Heritage Embroidered Lehenga from the Heritage Edit. Replace with your own description.',45000,null,'Silk','Heritage Edit','Wedding',true,true,true) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-001-XS','XS','Ivory',0 from products where slug='heritage-embroidered-lehenga' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-001-S','S','Ivory',1 from products where slug='heritage-embroidered-lehenga' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-001-M','M','Ivory',1 from products where slug='heritage-embroidered-lehenga' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-001-L','L','Ivory',1 from products where slug='heritage-embroidered-lehenga' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-001-XL','XL','Ivory',0 from products where slug='heritage-embroidered-lehenga' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('noor-gota-anarkali','NK-002','Noor Gota Anarkali',(select id from categories where name='Anarkalis'),'Noor Gota Anarkali from the Noor Edit. Replace with your own description.',18500,15900,'Georgette','Noor Edit','Festive',true,true,false) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-002-XS','XS','Ivory',1 from products where slug='noor-gota-anarkali' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-002-S','S','Ivory',1 from products where slug='noor-gota-anarkali' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-002-M','M','Ivory',1 from products where slug='noor-gota-anarkali' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-002-L','L','Ivory',1 from products where slug='noor-gota-anarkali' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-002-XL','XL','Ivory',1 from products where slug='noor-gota-anarkali' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('meher-organza-saree','NK-003','Meher Organza Saree',(select id from categories where name='Sarees'),'Meher Organza Saree from the Meher Collection. Replace with your own description.',22000,null,'Organza','Meher Collection','Reception',false,true,true) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-003-XS','XS','Ivory',0 from products where slug='meher-organza-saree' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-003-S','S','Ivory',1 from products where slug='meher-organza-saree' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-003-M','M','Ivory',1 from products where slug='meher-organza-saree' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-003-L','L','Ivory',1 from products where slug='meher-organza-saree' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-003-XL','XL','Ivory',1 from products where slug='meher-organza-saree' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('gul-sharara-set','NK-004','Gul Sharara Set',(select id from categories where name='Sharara Sets'),'Gul Sharara Set from the Gul Collection. Replace with your own description.',16500,null,'Chanderi','Gul Collection','Mehendi',true,false,true) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-004-XS','XS','Ivory',1 from products where slug='gul-sharara-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-004-S','S','Ivory',2 from products where slug='gul-sharara-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-004-M','M','Ivory',1 from products where slug='gul-sharara-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-004-L','L','Ivory',1 from products where slug='gul-sharara-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-004-XL','XL','Ivory',1 from products where slug='gul-sharara-set' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('riwaayat-kurta-set','NK-005','Riwaayat Kurta Set',(select id from categories where name='Kurta Sets'),'Riwaayat Kurta Set from the Riwaayat Edit. Replace with your own description.',9800,null,'Cotton Silk','Riwaayat Edit','Haldi',false,true,false) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-005-XS','XS','Ivory',1 from products where slug='riwaayat-kurta-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-005-S','S','Ivory',2 from products where slug='riwaayat-kurta-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-005-M','M','Ivory',2 from products where slug='riwaayat-kurta-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-005-L','L','Ivory',2 from products where slug='riwaayat-kurta-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-005-XL','XL','Ivory',1 from products where slug='riwaayat-kurta-set' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('noor-draped-dress','NK-006','Noor Draped Dress',(select id from categories where name='Dresses'),'Noor Draped Dress from the Noor Edit. Replace with your own description.',12400,10900,'Crepe','Noor Edit','Party',false,false,true) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-006-XS','XS','Ivory',0 from products where slug='noor-draped-dress' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-006-S','S','Ivory',0 from products where slug='noor-draped-dress' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-006-M','M','Ivory',0 from products where slug='noor-draped-dress' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-006-L','L','Ivory',0 from products where slug='noor-draped-dress' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-006-XL','XL','Ivory',0 from products where slug='noor-draped-dress' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('heritage-suit-set','NK-007','Heritage Suit Set',(select id from categories where name='Suit Sets'),'Heritage Suit Set from the Heritage Edit. Replace with your own description.',14200,null,'Raw Silk','Heritage Edit','Engagement',true,true,false) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-007-XS','XS','Ivory',1 from products where slug='heritage-suit-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-007-S','S','Ivory',1 from products where slug='heritage-suit-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-007-M','M','Ivory',1 from products where slug='heritage-suit-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-007-L','L','Ivory',1 from products where slug='heritage-suit-set' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-007-XL','XL','Ivory',1 from products where slug='heritage-suit-set' on conflict do nothing;
insert into products(slug,sku,name,category_id,description,price,sale_price,fabric,collection,occasion,featured,new_arrival,best_seller) values ('gul-embroidered-dupatta','NK-008','Gul Embroidered Dupatta',(select id from categories where name='Dupattas'),'Gul Embroidered Dupatta from the Gul Collection. Replace with your own description.',5600,null,'Tulle','Gul Collection','Festive',false,false,true) on conflict (slug) do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-008-XS','XS','Ivory',2 from products where slug='gul-embroidered-dupatta' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-008-S','S','Ivory',3 from products where slug='gul-embroidered-dupatta' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-008-M','M','Ivory',3 from products where slug='gul-embroidered-dupatta' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-008-L','L','Ivory',2 from products where slug='gul-embroidered-dupatta' on conflict do nothing;
insert into product_variants(product_id,sku,size,color,stock) select id,'NK-008-XL','XL','Ivory',2 from products where slug='gul-embroidered-dupatta' on conflict do nothing;
