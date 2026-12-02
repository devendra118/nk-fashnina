-- v6: SECURITY FIX. Run once in Supabase → SQL Editor (safe to run again).
-- Problem: the "own_upd" policy lets a logged-in customer update their own profile row, which includes the `role` column.
-- A customer could therefore turn themselves into an admin from the browser console and read every order and customer.
-- Fix 1: only full_name and phone may be changed from the website.
-- Fix 2: even so, any attempt to change `role` from the website (anon / authenticated users) is rejected.
--        Roles can still be changed from this SQL Editor or with the service key (e.g. to make someone an owner).

revoke update on profiles from anon, authenticated;
grant update (full_name, phone) on profiles to authenticated;

create or replace function protect_profile_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_user in ('anon', 'authenticated') then
    raise exception 'The role can only be changed from the Supabase SQL editor';
  end if;
  return new;
end $$;

drop trigger if exists protect_role on profiles;
create trigger protect_role before update on profiles for each row execute function protect_profile_role();

-- Check: this should return one row named protect_role
select tgname from pg_trigger where tgname = 'protect_role';
