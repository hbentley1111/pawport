-- Development-only linked marketplace. Explicit location enrollment, no client table grants.
create table everpaw_rehearsal.sites(
 id uuid primary key references public.service_provider_locations(id),
 zip text not null check(zip ~ '^[0-9]{5}$')
);
create table everpaw_rehearsal.slots(
 id uuid primary key default gen_random_uuid(),
 site uuid not null references everpaw_rehearsal.sites(id),
 starts timestamptz not null,
 service text not null check(service in ('Grooming','Nail trim','Bath')),
 cents integer not null check(cents between 1 and 100000),
 discount integer not null check(discount between 0 and 100),
 unique(site,starts)
);
create table everpaw_rehearsal.requests(
 id uuid primary key default gen_random_uuid(),
 slot uuid not null references everpaw_rehearsal.slots(id),
 claimant uuid not null,
 pet uuid not null references public.pets(id) on delete cascade,
 expires timestamptz not null,
 state text not null default 'pending' check(state in ('pending','confirmed','declined','expired')),
 changed timestamptz not null default clock_timestamp(),
 responder uuid,
 seen boolean not null default false
);
create unique index single_linked_hold on everpaw_rehearsal.requests(slot) where state in ('pending','confirmed');
create index linked_owner_updates on everpaw_rehearsal.requests(claimant,changed desc);
alter table everpaw_rehearsal.sites enable row level security;
alter table everpaw_rehearsal.slots enable row level security;
alter table everpaw_rehearsal.requests enable row level security;
revoke all on all tables in schema everpaw_rehearsal from public,anon,authenticated;

create function everpaw_rehearsal.scheduler(loc uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.service_provider_locations l
 join public.service_provider_memberships m on m.organization_id=l.organization_id
 where l.id=loc and m.user_id=auth.uid() and m.active and m.role in ('owner','admin','scheduling_manager')
 and public.service_provider_can_access_location(l.organization_id,l.id))
$$;
revoke all on function everpaw_rehearsal.scheduler(uuid) from public,anon,authenticated;

create function public.linked_demo_change(p_action text,p_id uuid,p_pet uuid default null,p_start timestamptz default null,
 p_service text default null,p_cents integer default null,p_discount integer default null)
returns text language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 s everpaw_rehearsal.slots%rowtype;
 r everpaw_rehearsal.requests%rowtype;
 instant timestamptz;
 org uuid;
begin
 if actor is null then return 'unavailable'; end if;
 if p_action='read' then
  update everpaw_rehearsal.requests set seen=true where claimant=actor and id=p_id and state in ('confirmed','declined');
  return 'read';
 end if;
 if p_action='publish' then
  if not everpaw_rehearsal.scheduler(p_id) or not exists(select from everpaw_rehearsal.sites where id=p_id)
   or p_start is null or date_trunc('minute',p_start)<=clock_timestamp() or p_start>clock_timestamp()+interval '90 days'
   or p_service is null or p_service not in ('Grooming','Nail trim','Bath')
   or p_cents is null or p_cents not between 1 and 100000 or p_discount is null or p_discount not between 0 and 100
   then return 'unavailable'; end if;
  insert into everpaw_rehearsal.slots(site,starts,service,cents,discount)
   values(p_id,date_trunc('minute',p_start),p_service,p_cents,p_discount) on conflict do nothing;
  if not found then return 'busy'; end if;
  return 'published';
 elsif p_action='claim' then
  select * into s from everpaw_rehearsal.slots where id=p_id for update;
 elsif p_action in ('confirm','decline') then
  select x.* into s from everpaw_rehearsal.slots x join everpaw_rehearsal.requests y on y.slot=x.id
    where y.id=p_id for update of x;
 else return 'unavailable';
 end if;
 instant:=clock_timestamp();
 if s.id is null or s.starts<=instant then return 'unavailable'; end if;
 select l.organization_id into org from public.service_provider_locations l
  join public.service_provider_organizations o on o.id=l.organization_id
  where l.id=s.site and l.status='active' and o.status='active' for share of l,o;
 if org is null then return 'unavailable'; end if;
 if p_action='claim' then
  if exists(select from public.service_provider_memberships where organization_id=org and user_id=actor and active)
   or not exists(select from public.pets p join public.households h on h.id=p.household_id where p.id=p_pet and h.owner_id=actor)
   then return 'unavailable'; end if;
  update everpaw_rehearsal.requests set state='expired',changed=instant where slot=s.id and state='pending' and expires<=instant;
  insert into everpaw_rehearsal.requests(slot,claimant,pet,expires) values(s.id,actor,p_pet,least(s.starts,instant+interval '10 minutes'))
    on conflict do nothing;
  if not found then return 'busy'; end if;
  return 'held';
 end if;
 if not everpaw_rehearsal.scheduler(s.site) then return 'unavailable'; end if;
 select * into r from everpaw_rehearsal.requests where id=p_id and slot=s.id for update;
 if r.id is null or r.claimant=actor or r.state<>'pending' or r.expires<=clock_timestamp()
   or not exists(select from public.pets p join public.households h on h.id=p.household_id where p.id=r.pet and h.owner_id=r.claimant)
   then return 'unavailable'; end if;
 update everpaw_rehearsal.requests set state=case p_action when 'confirm' then 'confirmed' else 'declined' end,
   responder=actor,changed=clock_timestamp(),seen=false where id=r.id and state='pending' and expires>clock_timestamp();
 if not found then return 'unavailable'; end if;
 return case p_action when 'confirm' then 'confirmed' else 'declined' end;
end $$;
revoke all on function public.linked_demo_change(text,uuid,uuid,timestamptz,text,integer,integer) from public,anon,authenticated;
grant execute on function public.linked_demo_change(text,uuid,uuid,timestamptz,text,integer,integer) to authenticated;

create function public.linked_demo_list(p_view text,p_zip text default null,p_request uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result jsonb;
begin
 if actor is null then return '[]'; end if;
 if p_view='sites' then
  select jsonb_agg(jsonb_build_object('id',l.id,'provider',o.name,'zip',a.zip)) into result
   from everpaw_rehearsal.sites a join public.service_provider_locations l on l.id=a.id
   join public.service_provider_organizations o on o.id=l.organization_id where everpaw_rehearsal.scheduler(l.id);
 elsif p_view in ('owner','provider','updates','calendar') then
  select jsonb_agg(v.payload order by v.starts) into result from (
   select s.starts,jsonb_build_object('id',s.id,'provider',o.name,'zip',a.zip,'service',s.service,
     'starts',s.starts,'cents',s.cents,'discount',s.discount,'request',r.id,'state',coalesce(r.state,'open'),
     'expires',r.expires,'seen',r.seen,'pet',case when r.claimant=actor then r.pet else null end) payload
   from everpaw_rehearsal.slots s join everpaw_rehearsal.sites a on a.id=s.site
   join public.service_provider_locations l on l.id=s.site join public.service_provider_organizations o on o.id=l.organization_id
   left join everpaw_rehearsal.requests r on r.slot=s.id and
    (case when p_view in ('updates','calendar') then r.claimant=actor and r.state in ('confirmed','declined')
     else r.state='confirmed' or (r.state='pending' and r.expires>now()) end)
   where case
    when p_view='updates' then r.id is not null
    when p_view='calendar' then r.state='confirmed' and s.starts>now()
    when p_view='provider' then everpaw_rehearsal.scheduler(l.id) and s.starts>now()
      and (p_request is null or r.id=p_request)
    else p_zip=a.zip and s.starts>now() and o.status='active' and l.status='active'
     and exists(select from public.households where owner_id=actor)
     and not exists(select from public.service_provider_memberships where organization_id=o.id and user_id=actor and active)
     and (r.id is null or r.claimant=actor)
    end
   order by case when p_view='updates' then r.changed end desc,s.starts limit 100
  ) v;
 end if;
 return coalesce(result,'[]'::jsonb);
end $$;
revoke all on function public.linked_demo_list(text,text,uuid) from public,anon,authenticated;
grant execute on function public.linked_demo_list(text,text,uuid) to authenticated;