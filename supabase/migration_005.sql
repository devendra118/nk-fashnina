-- v5: GST details + safer data. Run once in Supabase → SQL Editor (after migration_004.sql). Safe to run again.
-- 1) Registered GSTIN (NK FASHNINA / Neha Kumawat). Only fills it in if it is still empty; never overwrites one you typed in Admin.
insert into store_settings(key, value, is_public) values ('gstin', '"08RWTPK5770D1ZN"', true) on conflict (key) do nothing;
update store_settings set value = '"08RWTPK5770D1ZN"' where key = 'gstin' and value in ('""', 'null');

-- 2) One row per size for each product (stops duplicate sizes when a SKU is edited).
--    If this fails with "could not create unique index", you have duplicate size rows: delete the extras in Table editor, then run again.
create unique index if not exists product_variants_one_size on product_variants (product_id, size);

-- 3) Orders are quicker to look up by customer email and by Razorpay order id.
create index if not exists orders_email_idx on orders (lower(email));
