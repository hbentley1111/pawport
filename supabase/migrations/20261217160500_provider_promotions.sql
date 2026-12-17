create table everpaw_rehearsal.promo(
 slot uuid primary key references everpaw_rehearsal.slots(id) on delete cascade,
 campaign uuid not null,title text not null check(length(title) between 3 and 70),
 audience text not null check(audience in ('nearby','returning','either')),
 radius int not null check(radius in (5,10,25,50))
);
create table everpaw_rehearsal.promo_pref(
 actor uuid primary key references auth.users(id) on delete cascade,
 zip text not null check(zip ~ '^[0-9]{5}$'),radius int not null check(radius in (5,10,25,50)),
 nearby boolean not null,returning_ok boolean not null,category text not null check(category in ('All','Grooming','Boarding','Veterinary care')),
 updated timestamptz not null default now(),seen timestamptz not null default '-infinity',muted uuid[] not null default '{}'
);
alter table everpaw_rehearsal.promo enable row level security;
alter table everpaw_rehearsal.promo_pref enable row level security;
revoke all on everpaw_rehearsal.promo,everpaw_rehearsal.promo_pref from public,anon,authenticated;
create function everpaw_rehearsal.returning_client(who uuid,loc uuid,cutoff timestamptz)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from everpaw_rehearsal.slots s join everpaw_rehearsal.requests r on r.slot=s.id
 join everpaw_rehearsal.visit_log v on v.request_id=r.id
 where s.site=loc and r.claimant=who and r.state='confirmed' and s.cancelled_at is null and v.paid_at<=cutoff)
$$;
revoke all on function everpaw_rehearsal.returning_client(uuid,uuid,timestamptz) from public,anon,authenticated;
create function public.demo_promotions(op text,args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); loc uuid:=(args->>'site')::uuid; batch uuid:=gen_random_uuid(); t timestamptz; res jsonb;
begin
 if u is null then return null; end if;
 if op='publish' then
  if not everpaw_rehearsal.scheduler(loc) or not exists(select from everpaw_rehearsal.sites where id=loc)
  or coalesce(jsonb_array_length(args->'times'),0) not between 1 and 12 or coalesce((args->>'discount')::int,0) not between 1 and 100 then return null;end if;
  for t in select distinct value::timestamptz from jsonb_array_elements_text(args->'times') order by 1 loop
   if public.linked_demo_change('publish',loc,null,t,args->>'service',(args->>'price')::int,(args->>'discount')::int)<>'published' then raise exception 'Time unavailable';end if;
   insert into everpaw_rehearsal.promo select id,batch,btrim(args->>'title'),args->>'audience',(args->>'radius')::int
    from everpaw_rehearsal.slots where site=loc and starts=date_trunc('minute',t) and cancelled_at is null;
   if not found then raise exception 'No opening';end if;
  end loop;
  return to_jsonb(batch);
 elsif op='stats' then
 select jsonb_agg(x order by x.created desc) into res from (
 select p.campaign,p.title,p.audience,p.radius,s.service,s.discount,max(s.published_at) created,
 count(*) slots,count(*) filter(where s.cancelled_at is null and s.starts>now() and r.id is null) available,
 count(*) filter(where r.state='pending') holds,count(*) filter(where r.state='confirmed') bookings,
 count(v.paid_at) redeemed,coalesce(sum(round(s.cents*(100-s.discount)/100.0)) filter(where v.paid_at is not null),0) sales
 from everpaw_rehearsal.promo p join everpaw_rehearsal.slots s on s.id=p.slot
 left join everpaw_rehearsal.requests r on r.slot=s.id and (r.state='confirmed' or (r.state='pending' and r.expires>now()))
 left join everpaw_rehearsal.visit_log v on v.request_id=r.id
 where everpaw_rehearsal.scheduler(s.site)
 group by p.campaign,p.title,p.audience,p.radius,s.service,s.discount) x;
 return coalesce(res,'[]');
 end if;
 if not exists(select from public.households where owner_id=u) then return null; end if;
 if op='save' then
 insert into everpaw_rehearsal.promo_pref(actor,zip,radius,nearby,returning_ok,category)
 values(u,args->>'zip',(args->>'radius')::int,(args->>'nearby')::boolean,(args->>'returning')::boolean,args->>'category')
 on conflict(actor) do update set zip=excluded.zip,radius=excluded.radius,nearby=excluded.nearby,returning_ok=excluded.returning_ok,category=excluded.category,updated=now();
 return 'true';
 elsif op='off' then update everpaw_rehearsal.promo_pref set nearby=false,returning_ok=false,updated=now() where actor=u;return 'true';
 elsif op='seen' then update everpaw_rehearsal.promo_pref set seen=now() where actor=u;return 'true';
 elsif op='mute' then update everpaw_rehearsal.promo_pref set muted=array_append(muted,loc) where actor=u and not loc=any(muted) and exists(select from everpaw_rehearsal.sites where id=loc);return to_jsonb(found);
 elsif op='reset' then update everpaw_rehearsal.promo_pref set muted='{}' where actor=u;return 'true';
 elsif op='preferences' then return coalesce((select to_jsonb(f)-'actor' from everpaw_rehearsal.promo_pref f where actor=u),'{}');
 elsif op in ('browse','alerts') then
 select jsonb_agg(x order by x.starts) into res from (
 select s.id,s.site,o.name provider,a.zip,s.service,s.starts,s.cents,s.discount,p.title,p.radius,p.campaign,p.audience,
 s.published_at>f.seen unread,prior.past
 from everpaw_rehearsal.promo p join everpaw_rehearsal.slots s on s.id=p.slot
 join everpaw_rehearsal.sites a on a.id=s.site join public.service_provider_locations l on l.id=s.site
 join public.service_provider_organizations o on o.id=l.organization_id
 left join everpaw_rehearsal.promo_pref f on f.actor=u
 cross join lateral (select everpaw_rehearsal.returning_client(u,s.site,s.published_at) past) prior
 where s.cancelled_at is null and s.starts>now() and o.status='active' and l.status='active'
 and not exists(select from public.service_provider_memberships where organization_id=o.id and user_id=u and active)
 and not exists(select from everpaw_rehearsal.requests r where r.slot=s.id and (r.state='confirmed' or (r.state='pending' and r.expires>now())))
 and (p.audience<>'returning' or prior.past)
 and (op='browse' or (not s.site=any(f.muted) and (f.category='All' or f.category=case when s.service in ('Bath','Nail trim') then 'Grooming' else s.service end)
 and ((f.nearby and p.audience<>'returning') or (f.returning_ok and prior.past and p.audience<>'nearby'))))
 ) x;
 return coalesce(res,'[]');
 end if;
 return null;
end $$;
revoke all on function public.demo_promotions(text,jsonb) from public,anon;
grant execute on function public.demo_promotions(text,jsonb) to authenticated;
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
  if exists(select from everpaw_rehearsal.promo p where p.slot=s.id and p.audience='returning' and not everpaw_rehearsal.returning_client(actor,s.site,s.published_at)) then return 'unavailable';end if;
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
     and (r.id is null or r.claimant=caller_id) and (r.claimant=caller_id or not exists(select from everpaw_rehearsal.promo p where p.slot=s.id))
    end
   order by case when p_view='updates' then r.changed end desc,s.starts limit 100
  ) v;
 end if;
 return coalesce(result,'[]'::jsonb);
end $$;
revoke all on function public.linked_demo_list(text,text,uuid) from public,anon,authenticated;
grant execute on function public.linked_demo_list(text,text,uuid) to authenticated;