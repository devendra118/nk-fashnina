-- NK. fashnina: Supabase (PostgreSQL 15+) schema. Run in Supabase > SQL Editor.
-- All money is in INR rupees (numeric). Server code uses the service-role key; browsers use the anon key under RLS.

-- ========== PROFILES & ROLES ==========
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, phone text,
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now());
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id, full_name) values (new.id, new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
create function is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- ========== CATALOG ==========
create table categories (
  id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null,
  image_url text, sort_order int not null default 0, active boolean not null default true);
create table products (
  id uuid primary key default gen_random_uuid(), slug text unique not null, sku text unique not null, name text not null,
  category_id uuid references categories on delete set null, short_description text, description text,
  price numeric(10,2) not null check (price >= 0), sale_price numeric(10,2) check (sale_price is null or sale_price >= 0),
  fabric text, material text, care text,
  featured boolean not null default false, new_arrival boolean not null default false, active boolean not null default true,
  seo_title text, seo_description text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table product_images (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  url text not null, alt text, sort_order int not null default 0, is_main boolean not null default false);
create table product_variants (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  sku text unique not null, size text, color text, design text,
  price numeric(10,2) check (price is null or price >= 0),             -- null = use product price
  stock int not null default 0 check (stock >= 0),                      -- DB refuses negative stock
  image_url text, active boolean not null default true,
  unique nulls not distinct (product_id, size, color, design));
create table inventory_movements (                                      -- audit trail of every stock change
  id bigint generated always as identity primary key, variant_id uuid not null references product_variants on delete cascade,
  delta int not null, reason text not null, order_id uuid, created_by uuid, created_at timestamptz not null default now());

-- ========== CUSTOMERS ==========
create table addresses (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles on delete cascade,
  label text, name text not null, phone text not null, line1 text not null, city text not null, state text not null,
  pin text not null check (pin ~ '^\d{6}$'), is_default boolean not null default false);
create table wishlist (user_id uuid references profiles on delete cascade, product_id uuid references products on delete cascade, primary key (user_id, product_id));
create table reviews (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references products on delete cascade,
  user_id uuid not null references profiles on delete cascade, rating int not null check (rating between 1 and 5),
  comment text, image_url text, approved boolean not null default false, created_at timestamptz not null default now(),
  unique (product_id, user_id));

-- ========== COUPONS ==========
create table coupons (
  id uuid primary key default gen_random_uuid(), code text unique not null,
  type text not null check (type in ('percent','fixed')), value numeric(10,2) not null check (value > 0),
  min_order numeric(10,2) not null default 0, max_discount numeric(10,2), starts_at timestamptz, expires_at timestamptz,
  usage_limit int, per_user_limit int, active boolean not null default true);

-- ========== ORDERS & PAYMENTS ==========
create sequence order_seq start 1001;
create table orders (
  id uuid primary key default gen_random_uuid(), order_number text unique not null default 'NK-' || nextval('order_seq'),
  user_id uuid references profiles on delete set null,                  -- null = guest checkout
  name text not null, email text not null, phone text not null, shipping_address jsonb not null,
  subtotal numeric(10,2) not null, discount numeric(10,2) not null default 0, shipping_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null, coupon_code text,
  status text not null default 'PENDING' check (status in ('PENDING','PAYMENT_PENDING','PAID','CONFIRMED','PROCESSING','PACKED','SHIPPED','OUT_FOR_DELIVERY','DELIVERED','CANCELLED','RETURN_REQUESTED','RETURNED','REFUNDED')),
  payment_method text not null check (payment_method in ('razorpay','cod')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','failed','refunded')),
  razorpay_order_id text unique, needs_review boolean not null default false, tracking_url text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table order_items (                                              -- snapshot: later price changes never alter old orders
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade,
  variant_id uuid references product_variants on delete set null, product_id uuid references products on delete set null,
  name text not null, sku text, size text, color text, qty int not null check (qty > 0), unit_price numeric(10,2) not null);
create table order_status_history (
  id bigint generated always as identity primary key, order_id uuid not null references orders on delete cascade,
  status text not null, note text, changed_by uuid, created_at timestamptz not null default now());
create table payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders on delete cascade,
  razorpay_order_id text, razorpay_payment_id text unique, status text not null, amount numeric(10,2) not null,
  raw jsonb, created_at timestamptz not null default now());
create table coupon_usage (
  id uuid primary key default gen_random_uuid(), coupon_id uuid not null references coupons, user_id uuid references profiles,
  order_id uuid not null references orders on delete cascade, created_at timestamptz not null default now());

-- ========== SETTINGS (no code edits for shipping, contact, homepage text) ==========
create table store_settings (key text primary key, value jsonb not null, is_public boolean not null default true);

-- ========== INDEXES & TIMESTAMPS ==========
create index on products (category_id); create index on products (active, created_at desc);
create index on product_variants (product_id); create index on product_images (product_id);
create index on orders (user_id); create index on orders (status, created_at desc); create index on order_items (order_id);
create function touch_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger t_products before update on products for each row execute function touch_updated_at();
create trigger t_orders before update on orders for each row execute function touch_updated_at();

-- ========== SERVER-SIDE BUSINESS LOGIC ==========
create function coupon_discount(p_code text, p_subtotal numeric, p_user uuid) returns numeric
language plpgsql stable security definer set search_path=public as $$
declare c coupons; d numeric;
begin
  select * into c from coupons where upper(code)=upper(p_code) and active and (starts_at is null or starts_at<=now()) and (expires_at is null or expires_at>now());
  if not found or p_subtotal < c.min_order then return 0; end if;
  if c.usage_limit is not null and (select count(*) from coupon_usage where coupon_id=c.id) >= c.usage_limit then return 0; end if;
  if p_user is not null and c.per_user_limit is not null and (select count(*) from coupon_usage where coupon_id=c.id and user_id=p_user) >= c.per_user_limit then return 0; end if;
  d := case when c.type='percent' then p_subtotal*c.value/100 else c.value end;
  if c.max_discount is not null then d := least(d, c.max_discount); end if;
  return least(round(d,2), p_subtotal);
end $$;

-- Idempotent: safe to call from both the Razorpay verify step and the webhook. Call ONLY after verifying the signature.
create function confirm_order_payment(p_order uuid, p_payment text, p_amount numeric) returns text
language plpgsql security definer set search_path=public as $$
declare o orders; i order_items; short boolean := false; st text;
begin
  select * into o from orders where id=p_order for update;                -- row lock: concurrent callbacks queue here
  if not found then return 'not_found'; end if;
  if o.payment_status='paid' then return 'already_paid'; end if;
  if p_amount <> o.total then return 'amount_mismatch'; end if;
  for i in select * from order_items where order_id=p_order loop
    update product_variants set stock = stock - i.qty where id=i.variant_id and stock >= i.qty;
    if found then insert into inventory_movements(variant_id,delta,reason,order_id) values (i.variant_id,-i.qty,'sale',p_order);
    else short := true; end if;                                           -- sold out meanwhile: flag for refund/restock
  end loop;
  st := case when short then 'PAID' else 'CONFIRMED' end;
  update orders set payment_status='paid', status=st, needs_review=short where id=p_order;
  insert into order_status_history(order_id,status,note) values (p_order, st, case when short then 'Stock shortfall: refund or restock' else 'Payment verified' end);
  insert into payments(order_id,razorpay_order_id,razorpay_payment_id,status,amount) values (p_order,o.razorpay_order_id,p_payment,'captured',p_amount) on conflict (razorpay_payment_id) do nothing;
  if o.coupon_code is not null then insert into coupon_usage(coupon_id,user_id,order_id) select id,o.user_id,p_order from coupons where upper(code)=upper(o.coupon_code); end if;
  return case when short then 'paid_stock_shortfall' else 'ok' end;
end $$;
revoke execute on function confirm_order_payment(uuid,text,numeric) from public, anon, authenticated;
grant execute on function confirm_order_payment(uuid,text,numeric) to service_role;

-- ========== ROW LEVEL SECURITY ==========
do $$ declare t text; begin
  foreach t in array array['profiles','categories','products','product_images','product_variants','inventory_movements','addresses','wishlist','reviews','coupons','orders','order_items','order_status_history','payments','coupon_usage','store_settings'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy admin_all on %I for all using (is_admin()) with check (is_admin())', t);
  end loop; end $$;
create policy pub_read on categories for select using (active);
create policy pub_read on products for select using (active);
create policy pub_read on product_images for select using (exists (select 1 from products p where p.id=product_id and p.active));
create policy pub_read on product_variants for select using (active);
create policy pub_read on store_settings for select using (is_public);
create policy pub_read on reviews for select using (approved);
create policy own_ins on reviews for insert with check (user_id = auth.uid());
create policy own_read on profiles for select using (id = auth.uid());
create policy own_upd on profiles for update using (id = auth.uid());
revoke update on profiles from authenticated; grant update (full_name, phone) on profiles to authenticated;   -- users can never make themselves admin
create policy own_all on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_all on wishlist for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_read on orders for select using (user_id = auth.uid());
create policy own_read on order_items for select using (exists (select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
create policy own_read on order_status_history for select using (exists (select 1 from orders o where o.id=order_id and o.user_id=auth.uid()));
-- Orders/payments are written only by server code using the service-role key. Coupons, payments, inventory: admin only.

-- ========== IMAGE STORAGE ==========
insert into storage.buckets (id, name, public) values ('product-images','product-images',true) on conflict do nothing;
create policy img_admin_write on storage.objects for all to authenticated using (bucket_id='product-images' and is_admin()) with check (bucket_id='product-images' and is_admin());

-- ========== STARTER DATA ==========
insert into store_settings(key,value,is_public) values
 ('store_name','"NK. fashnina"',true), ('contact_email','"designerneha088@gmail.com"',true), ('phone','"+91 83022 96663"',true),
 ('whatsapp','"918302296663"',true), ('instagram','"https://www.instagram.com/neha.kumaw288/"',true),
 ('shipping_fee','99',true), ('free_shipping_above','1999',true), ('cod_enabled','true',true), ('announcement','"Discover the New Collection"',true);
insert into categories(slug,name,sort_order) values ('sarees','Sarees',1),('lehengas','Lehengas',2),('anarkalis','Anarkalis',3),('suit-sets','Suit Sets',4),
 ('kurtis','Kurtis',5),('dresses','Dresses',6),('co-ord-sets','Co-ord Sets',7),('dupattas','Dupattas',8);
insert into coupons(code,type,value,min_order,max_discount) values ('WELCOME10','percent',10,1000,1500);

-- After your sister registers on the site, make her admin (run once):
-- update profiles set role='admin' where id = (select id from auth.users where email='designerneha088@gmail.com');
