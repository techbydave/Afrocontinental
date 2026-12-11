-- Lock Dave's login (dave@techbydave.com, UX designer): role, access and the row
-- can't be changed or removed except from the SQL editor (postgres).
create or replace function public.afro_protect_staff() returns trigger
language plpgsql set search_path = public as $$
begin
  if lower(old.email) = 'dave@techbydave.com' and current_user not in ('postgres','supabase_admin') then
    if tg_op = 'DELETE' then
      raise exception 'This login is protected and can''t be removed.';
    end if;
    if new.role is distinct from old.role or new.active is distinct from old.active or lower(new.email) <> lower(old.email) then
      raise exception 'This login is protected and can''t be changed.';
    end if;
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
drop trigger if exists afro_protect_staff on public.afro_staff;
create trigger afro_protect_staff before update or delete on public.afro_staff
  for each row execute function public.afro_protect_staff();

create or replace function public.afro_protect_auth_user() returns trigger
language plpgsql set search_path = public as $$
begin
  if lower(old.email) = 'dave@techbydave.com' and current_user not in ('postgres','supabase_admin') then
    raise exception 'This login is protected and can''t be removed.';
  end if;
  return old;
end $$;
drop trigger if exists afro_protect_auth_user on auth.users;
create trigger afro_protect_auth_user before delete on auth.users
  for each row execute function public.afro_protect_auth_user();
