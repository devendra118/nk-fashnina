-- Cut categories down to 5: Lehengas, Sarees, Suits & Kurtas, Dresses, Sale. Run once in Supabase SQL Editor.
insert into categories(slug,name,sort_order) values ('suits-kurtas','Suits & Kurtas',3),('sale','Sale',5) on conflict (slug) do nothing;
update products set category_id=(select id from categories where slug='suits-kurtas') where category_id in (select id from categories where slug in ('anarkalis','suit-sets','kurtis','sharara-sets','kurta-sets','dupattas'));
update products set category_id=(select id from categories where slug='dresses') where category_id in (select id from categories where slug in ('co-ord-sets','festive-wear','wedding-wear'));
delete from categories where slug not in ('lehengas','sarees','suits-kurtas','dresses','sale');
update categories set sort_order = case slug when 'lehengas' then 1 when 'sarees' then 2 when 'suits-kurtas' then 3 when 'dresses' then 4 else 5 end;
