begin;
alter table public.pet_email_aliases add column public_alias text;
create function public.assign_pet_email_alias() returns trigger language plpgsql security invoker set search_path = '' as $$
declare slug text;
begin
 select trim(both '-' from left(regexp_replace(lower(p.name),'[^a-z0-9]+','-','g'),24)) into slug from public.pets p where p.id=new.pet_id;
 new.public_alias := coalesce(nullif(slug,''),'pet') || '-' || left(replace(new.token::text,'-',''),16);
 return new;
end;
$$;
create trigger assign_pet_email_alias before insert on public.pet_email_aliases for each row execute function public.assign_pet_email_alias();
update public.pet_email_aliases a set public_alias=coalesce(nullif(trim(both '-' from left(regexp_replace(lower(p.name),'[^a-z0-9]+','-','g'),24)),''),'pet') || '-' || left(replace(a.token::text,'-',''),16) from public.pets p where p.id=a.pet_id;
alter table public.pet_email_aliases alter column public_alias set not null, add constraint pet_email_public_alias_unique unique(public_alias), add constraint pet_email_public_alias_format check(public_alias ~ '^[a-z0-9][a-z0-9-]{0,23}-[0-9a-f]{16}$');
revoke execute on function public.assign_pet_email_alias() from public,anon,authenticated;
commit;
