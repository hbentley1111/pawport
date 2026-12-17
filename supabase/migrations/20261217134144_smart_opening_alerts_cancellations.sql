alter table everpaw_rehearsal.slots add column cancelled_at timestamptz, add column published_at timestamptz not null default clock_timestamp();
alter table everpaw_rehearsal.slots drop constraint slots_service_check,
 add constraint slots_service_check check(service in ('Grooming','Nail trim','Bath','Veterinary care','Boarding'));
alter table everpaw_rehearsal.requests drop constraint requests_state_check,
 add constraint requests_state_check check(state in ('pending','confirmed','declined','expired','cancelled'));
alter table everpaw_rehearsal.slots drop constraint slots_site_starts_key;
create unique index linked_live_times on everpaw_rehearsal.slots(site,starts) where cancelled_at is null;
create table everpaw_rehearsal.watches(
 actor uuid primary key references auth.users(id) on delete cascade,
 zip text not null check(zip ~ '^[0-9]{5}$'),
 radius integer not null check(radius in (5,10,25,50)),
 category text not null check(category in ('All','Grooming','Veterinary care','Boarding')),
 targets text[] not null check(cardinality(targets)<=1000),
 since timestamptz not null default clock_timestamp(),
 last_read timestamptz not null default clock_timestamp()
);
alter table everpaw_rehearsal.watches enable row level security;
revoke all on everpaw_rehearsal.watches from public,anon,authenticated;
create function public.linked_watch(p_action text,p_zip text default null,p_radius integer default null,
 p_category text default null,p_targets text[] default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if u is null or not exists(select from public.households where owner_id=u) then return null; end if;
 if p_action='areas' then
   return (select coalesce(jsonb_agg(distinct zip),'[]') from everpaw_rehearsal.sites);
 elsif p_action='save' then
   if p_targets is null or cardinality(p_targets)>1000 or exists(select from unnest(p_targets) z where not exists(select from everpaw_rehearsal.sites where zip=z)) then raise exception 'Invalid search area'; end if;
   insert into everpaw_rehearsal.watches(actor,zip,radius,category,targets) values(u,p_zip,p_radius,p_category,p_targets)
   on conflict(actor) do update set zip=excluded.zip,radius=excluded.radius,category=excluded.category,targets=excluded.targets,since=clock_timestamp(),last_read=clock_timestamp();
 elsif p_action='stop' then
   delete from everpaw_rehearsal.watches where actor=u;
 elsif p_action='seen' then
   update everpaw_rehearsal.watches set last_read=clock_timestamp() where actor=u;
 end if;
 select jsonb_build_object('enabled',true,'zip',zip,'radius',radius,'category',category)
 into result from everpaw_rehearsal.watches where actor=u;
 return coalesce(result,jsonb_build_object('enabled',false));
end $$;
revoke all on function public.linked_watch(text,text,integer,text,text[]) from public,anon,authenticated;
grant execute on function public.linked_watch(text,text,integer,text,text[]) to authenticated;
create or replace function public.linked_demo_change(p_action text,p_id uuid,p_pet uuid default null,p_start timestamptz default null,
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
  update everpaw_rehearsal.requests set seen=true where claimant=actor and id=p_id and state in ('confirmed','declined','cancelled');
  return 'read';
 end if;
 if p_action='publish' then
  if not everpaw_rehearsal.scheduler(p_id) or not exists(select from everpaw_rehearsal.sites where id=p_id)
   or p_start is null or date_trunc('minute',p_start)<=clock_timestamp() or p_start>clock_timestamp()+interval '90 days'
   or p_service is null or p_service not in ('Grooming','Nail trim','Bath','Veterinary care','Boarding')
   or p_cents is null or p_cents not between 1 and 100000 or p_discount is null or p_discount not between 0 and 100
   then return 'unavailable'; end if;
  insert into everpaw_rehearsal.slots(site,starts,service,cents,discount)
   values(p_id,date_trunc('minute',p_start),p_service,p_cents,p_discount) on conflict do nothing;
  if not found then return 'busy'; end if;
  return 'published';
 elsif p_action in ('claim','cancel') then
  select * into s from everpaw_rehearsal.slots where id=p_id for update;
 elsif p_action in ('confirm','decline') then
  select x.* into s from everpaw_rehearsal.slots x join everpaw_rehearsal.requests y on y.slot=x.id
    where y.id=p_id for update of x;
 else return 'unavailable';
 end if;
 instant:=clock_timestamp();
 if s.id is null or s.cancelled_at is not null or s.starts<=instant then return 'unavailable'; end if;
 select l.organization_id into org from public.service_provider_locations l
  join public.service_provider_organizations o on o.id=l.organization_id
  where l.id=s.site and l.status='active' and o.status='active' for share of l,o;
 if org is null then return 'unavailable'; end if;
 if p_action='cancel' then
  if not everpaw_rehearsal.scheduler(s.site) then return 'unavailable'; end if;
  update everpaw_rehearsal.slots set cancelled_at=instant where id=s.id;
  update everpaw_rehearsal.requests set state='cancelled',changed=instant,responder=actor,seen=false
   where slot=s.id and (state='confirmed' or (state='pending' and expires>instant));
  return 'cancelled';
 end if;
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

create or replace function public.linked_demo_list(p_view text,p_zip text default null,p_request uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare caller_id uuid:=auth.uid(); result jsonb;
begin
 if caller_id is null then return '[]'; end if;
 if p_view='sites' then
  select jsonb_agg(jsonb_build_object('id',l.id,'provider',o.name,'zip',a.zip)) into result
   from everpaw_rehearsal.sites a join public.service_provider_locations l on l.id=a.id
   join public.service_provider_organizations o on o.id=l.organization_id where everpaw_rehearsal.scheduler(l.id);
 elsif p_view in ('owner','provider','updates','calendar','matches') then
  select jsonb_agg(v.payload order by v.starts) into result from (
   select s.starts,jsonb_build_object('id',s.id,'provider',o.name,'zip',a.zip,'service',s.service,
     'starts',s.starts,'cents',s.cents,'discount',s.discount,'request',r.id,'state',coalesce(r.state,'open'),
     'expires',r.expires,'seen',case when p_view='matches' then s.published_at<=w.last_read else r.seen end,'pet',case when r.claimant=caller_id then r.pet else null end) payload
   from everpaw_rehearsal.slots s join everpaw_rehearsal.sites a on a.id=s.site
   join public.service_provider_locations l on l.id=s.site join public.service_provider_organizations o on o.id=l.organization_id
   left join everpaw_rehearsal.requests r on r.slot=s.id and
    (case when p_view in ('updates','calendar') then r.claimant=caller_id and r.state in ('confirmed','declined','cancelled')
     else r.state='confirmed' or (r.state='pending' and r.expires>now()) end)
   left join everpaw_rehearsal.watches w on w.actor=caller_id
   where (s.cancelled_at is null or p_view='updates') and case
    when p_view='updates' then r.id is not null
    when p_view='calendar' then r.state='confirmed' and s.starts>now()
    when p_view='provider' then everpaw_rehearsal.scheduler(l.id) and s.starts>now()
      and (p_request is null or r.id=p_request)
    else ((p_view='owner' and a.zip=any(string_to_array(p_zip,','))) or (p_view='matches' and a.zip=any(w.targets) and s.published_at>w.since and r.id is null and
 (w.category='All' or w.category=case when s.service in ('Bath','Nail trim') then 'Grooming' else s.service end))) and s.starts>now() and o.status='active' and l.status='active'
     and exists(select from public.households where owner_id=caller_id)
     and not exists(select from public.service_provider_memberships where organization_id=o.id and user_id=caller_id and active)
     and (r.id is null or r.claimant=caller_id)
    end
   order by case when p_view='updates' then r.changed end desc,s.starts limit 100
  ) v;
 end if;
 return coalesce(result,'[]'::jsonb);
end $$;
revoke all on function public.linked_demo_list(text,text,uuid) from public,anon,authenticated;
grant execute on function public.linked_demo_list(text,text,uuid) to authenticated;