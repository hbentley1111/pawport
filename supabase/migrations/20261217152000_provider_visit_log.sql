create table everpaw_rehearsal.visit_log(
 request_id uuid primary key references everpaw_rehearsal.requests(id) on delete cascade,
 requested_at timestamptz, acknowledged_at timestamptz, checked_at timestamptz, paid_at timestamptz
);
alter table everpaw_rehearsal.visit_log enable row level security;
revoke all on everpaw_rehearsal.visit_log from public,anon,authenticated;

create function public.demo_visit_log(p_action text,p_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); v record; result jsonb; instant timestamptz:=now();
begin
 if actor is null then return null; end if;
 if p_action in ('schedule','inbox') then
 select coalesce(jsonb_agg(jsonb_build_object(
 'id',r.id,'service',s.service,'starts',s.starts,'location',o.name,
 'client',case when p_action='schedule' then left(md5(s.site::text||r.claimant::text),10) end,
 'pet',case when p_action='schedule' then left(md5(s.site::text||r.pet::text),8) else p.name end,
 'price',round(s.cents*(100-s.discount)/100.0),'requested',a.requested_at is not null,
 'seen',a.acknowledged_at is not null,'checked',a.checked_at is not null,'paid',a.paid_at is not null,
 'past',s.starts<=instant) order by s.starts),'[]'::jsonb) into result
 from everpaw_rehearsal.requests r join everpaw_rehearsal.slots s on s.id=r.slot
 join public.service_provider_locations l on l.id=s.site join public.service_provider_organizations o on o.id=l.organization_id
 left join everpaw_rehearsal.visit_log a on a.request_id=r.id
 left join public.pets p on p.id=r.pet and r.claimant=actor
 where r.state='confirmed' and s.cancelled_at is null and
 case when p_action='schedule' then everpaw_rehearsal.scheduler(s.site)
 else r.claimant=actor and a.requested_at is not null and a.checked_at is null and s.starts>instant end;
 return result;
 end if;
 select s.site,s.starts,r.claimant into v from everpaw_rehearsal.requests r
 join everpaw_rehearsal.slots s on s.id=r.slot where r.id=p_id and r.state='confirmed'
 and s.cancelled_at is null and (r.claimant=actor or everpaw_rehearsal.scheduler(s.site)) for update of s;
 if not found then return null; end if;
 if p_action='seen' and v.claimant=actor and v.starts>instant then
 update everpaw_rehearsal.visit_log set acknowledged_at=instant where request_id=p_id and requested_at is not null and checked_at is null and acknowledged_at is null;
 elsif not everpaw_rehearsal.scheduler(v.site) then return null;
 elsif p_action='request' and v.starts>instant then
 insert into everpaw_rehearsal.visit_log(request_id,requested_at) values(p_id,instant) on conflict do nothing;
 elsif p_action='check' and v.starts>instant then
 update everpaw_rehearsal.visit_log set checked_at=instant where request_id=p_id and requested_at is not null and checked_at is null;
 elsif p_action='paid' and v.starts<=instant then
 insert into everpaw_rehearsal.visit_log(request_id,paid_at) values(p_id,instant)
 on conflict(request_id) do update set paid_at=instant where everpaw_rehearsal.visit_log.paid_at is null;
 else return null;
 end if;
 return to_jsonb(found);
end $$;
revoke all on function public.demo_visit_log(text,uuid) from public,anon;
grant execute on function public.demo_visit_log(text,uuid) to authenticated;