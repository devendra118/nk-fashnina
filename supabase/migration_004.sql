-- v4: homepage banners, invoice details, homepage text from the approved design. Run once in Supabase → SQL Editor
-- (after schema.sql, migration_002.sql and migration_003.sql). Safe to run again.
insert into store_settings(key, value, is_public) values
  ('hero_kicker',      '"Handcrafted in Jaipur"', true),
  ('hero_title',       '"Prints, *patience* & heritage"', true),
  ('tagline',          '"Designer lehengas, sarees and suits made with block print, bandhani and gota patti. Limited pieces, finished by hand."', true),
  ('home_banners',     '[]', true),          -- managed in Admin → Homepage banners
  ('business_address', '"Jaipur, Rajasthan, India"', true),
  ('gstin',            '""', true)           -- fill in Admin → Settings only if GST-registered
on conflict (key) do nothing;

-- The old default announcement text is replaced by the automatic "Free shipping · COD · Designed in Jaipur" line.
update store_settings set value = '""' where key = 'announcement' and value = '"Discover the New Collection"';
