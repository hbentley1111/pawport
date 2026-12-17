create table everpaw_rehearsal.med_schedule(
 id uuid primary key default gen_random_uuid(),actor uuid not null references auth.users on delete cascade,
 pet uuid not null references public.pets(id) on delete cascade,
 medicine text not null check(length(medicine) between 1 and 100),directions text not null check(length(directions)<=400),
 zone text not null,first_day date not null,last_day date not null,clock_times time[] not null,
 created timestamptz not null default now(), stopped timestamptz
);
create table everpaw_rehearsal.med_dose(
 id uuid primary key default gen_random_uuid(),schedule uuid not null references everpaw_rehearsal.med_schedule on delete cascade,
 due timestamptz not null,outcome text check(outcome in ('given','skipped')),logged timestamptz,unique(schedule,due)
);
create index med_actor on everpaw_rehearsal.med_schedule(actor,pet);
alter table everpaw_rehearsal.med_schedule enable row level security;
alter table everpaw_rehearsal.med_dose enable row level security;
revoke all on everpaw_rehearsal.med_schedule,everpaw_rehearsal.med_dose from public,authenticated,anon;
create function public.medication_tracker(op text,args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();target uuid:=(args->>'id')::uuid;z text:=args->>'zone';a date:=(args->>'first')::date;b date:=(args->>'last')::date;
 timeset time[]; answer jsonb; sid uuid; n bigint; t timestamptz;
begin
 if u is null then return null;end if;
 if op='add' then
  if not exists(select from public.pets p join public.households h on h.id=p.household_id where h.owner_id=u and p.id=target)
    or not exists(select from pg_catalog.pg_timezone_names where name=z) then return null;end if;
  if a is null or b is null or not isfinite(a) or not isfinite(b) or b<a or b-a>364 or a<(now() at time zone z)::date or a>(now() at time zone z)::date+365 then return null;end if;
  if coalesce(jsonb_array_length(args->'times'),0) not between 1 and 4 then return null;end if;
  select array_agg(distinct x::time order by x::time) into timeset from jsonb_array_elements_text(args->'times') x where x ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$';
  if timeset is null or cardinality(timeset)<>jsonb_array_length(args->'times') then return null;end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text,42));
  if (select count(*) from everpaw_rehearsal.med_schedule where actor=u and (created>now()-interval '1 day' or (stopped is null and last_day>=current_date-1)))>=50 then return null;end if;
  if exists(select from everpaw_rehearsal.med_schedule where actor=u and pet=target and stopped is null and lower(medicine)=lower(btrim(args->>'medicine')) and a<=last_day and b>=first_day and (clock_times && timeset or zone<>z)) then return null;end if;
  insert into everpaw_rehearsal.med_schedule(actor,pet,medicine,directions,zone,first_day,last_day,clock_times) values(u,target,btrim(args->>'medicine'),btrim(coalesce(args->>'directions','')),z,a,b,timeset) returning id into sid;
  insert into everpaw_rehearsal.med_dose(schedule,due)
   select sid,((a+i)+tm) at time zone z from generate_series(0,b-a) i cross join unnest(timeset) tm
   where ((a+i)+tm) at time zone z>=date_trunc('minute',now());
  if not found then raise exception 'No future times';end if;
  return to_jsonb(sid);
 end if;
 if op in ('given','skipped','stop') then
  select s.id into sid from everpaw_rehearsal.med_schedule s join public.pets p on p.id=s.pet join public.households h on h.id=p.household_id
   where s.actor=u and h.owner_id=u and s.stopped is null and case when op='stop' then s.id=target else exists(select from everpaw_rehearsal.med_dose d where d.id=target and d.schedule=s.id) end for update of s;
  if sid is null then return null;end if;
  if op='stop' then update everpaw_rehearsal.med_schedule set stopped=now() where id=sid;
  else update everpaw_rehearsal.med_dose set outcome=op,logged=now() where schedule=sid and id=target and due<=now() and outcome is null;
  end if;
  return to_jsonb(found);
 end if;
 if op='count' then
  select count(*),max(d.due) into n,t from everpaw_rehearsal.med_schedule s join everpaw_rehearsal.med_dose d on d.schedule=s.id
    join public.pets p on p.id=s.pet join public.households h on h.id=p.household_id
    where s.actor=u and h.owner_id=u and s.stopped is null and d.due<=now() and d.outcome is null;
  return jsonb_build_object('count',n,'latest',t);
 end if;
 if op in ('list','calendar') then
  select jsonb_agg(jsonb_build_object('id',s.id,'name',s.medicine,'pet',p.name,'instructions',s.directions,'zone',s.zone,'times',s.clock_times,'last',s.last_day,'stopped',s.stopped,
  'next',(select min(due) from everpaw_rehearsal.med_dose where schedule=s.id and due>now() and outcome is null and s.stopped is null),
  'doses',coalesce((select jsonb_agg(q) from (select id,due,outcome,logged from everpaw_rehearsal.med_dose where schedule=s.id and
    case when op='calendar' then due>now() and outcome is null else due<=now() and (outcome is not null or s.stopped is null) end
    order by due desc limit 1460) q),'[]'::jsonb)) order by s.created desc)
  into answer from everpaw_rehearsal.med_schedule s join public.pets p on p.id=s.pet join public.households h on h.id=p.household_id
  where s.actor=u and h.owner_id=u and (op='list' or (s.id=target and s.stopped is null));
  return coalesce(answer,'[]');
 end if;
 return null;
end $$;
revoke all on function public.medication_tracker(text,jsonb) from public,anon;
grant execute on function public.medication_tracker(text,jsonb) to authenticated;