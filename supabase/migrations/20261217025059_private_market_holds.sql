-- Private owner-only simulation. Never issues a provider credential or a real booking.
alter table public.market_claims add column attempt_id uuid not null default gen_random_uuid();
create unique index market_claim_attempt on public.market_claims(attempt_id);
-- Existing clients can still submit the three identifiers. Timing and status are database-owned.
revoke insert on public.market_claims from authenticated;
revoke insert (created_at,status,attempt_id) on public.market_claims from authenticated;
grant insert(opening_id,user_id,pet_id) on public.market_claims to authenticated;
grant select(attempt_id) on public.market_claims to authenticated;
create table everpaw_rehearsal.market_history (
 event_id bigint generated always as identity primary key,
 opening_id uuid not null references public.market_openings(id) on delete cascade,
 actor uuid not null,
 attempt_id uuid not null,
 decision text not null check(decision in ('held','confirmed','declined','expired')),
 happened_at timestamptz not null default clock_timestamp(),
 unique(attempt_id,decision)
);
alter table everpaw_rehearsal.market_history enable row level security;
revoke all on everpaw_rehearsal.market_history from public,anon,authenticated;

create function public.market_demo_action(p_opening uuid,p_action text,p_pet uuid default null,p_attempt uuid default null)
returns text language plpgsql security definer set search_path='' as $$
declare
  acting uuid:=auth.uid();
  slot public.market_openings%rowtype;
  prior public.market_claims%rowtype;
  current_time_utc timestamptz;
  next_id uuid;
  outcome text;
begin
  if acting is null or p_action is null or p_action not in ('hold','confirm','decline') then
    raise exception 'Unavailable' using errcode='42501';
  end if;
  select * into slot from public.market_openings where id=p_opening and owner_id=acting for update;
  if not found then raise exception 'Unavailable' using errcode='42501'; end if;
  select * into prior from public.market_claims where opening_id=p_opening for update;
  if found and prior.user_id<>acting then return 'unavailable'; end if;
  current_time_utc:=clock_timestamp();
  if slot.starts_at<=current_time_utc then return 'closed'; end if;
  if p_action='hold' then
    if not exists (select 1 from public.pets p join public.households h on h.id=p.household_id
      where p.id=p_pet and h.owner_id=acting) then raise exception 'Unavailable' using errcode='42501'; end if;
    if prior.status='confirmed' then return 'booked'; end if;
    if prior.status='pending' then
      if prior.created_at+interval '10 minutes'>current_time_utc then return 'busy'; end if;
      insert into everpaw_rehearsal.market_history(opening_id,actor,attempt_id,decision)
        values(p_opening,acting,prior.attempt_id,'expired') on conflict do nothing;
    end if;
    next_id:=gen_random_uuid();
    if prior.opening_id is null then
      insert into public.market_claims(opening_id,user_id,pet_id,created_at,attempt_id)
      values(p_opening,acting,p_pet,current_time_utc,next_id)
      on conflict(opening_id) do nothing;
      if not found then return 'unavailable'; end if;
    else
      update public.market_claims set pet_id=p_pet,status='pending',created_at=current_time_utc,attempt_id=next_id
        where opening_id=p_opening;
    end if;
    outcome:='held';
  else
    if prior.status is distinct from 'pending' or prior.attempt_id is distinct from p_attempt then return 'stale'; end if;
    if prior.created_at+interval '10 minutes'<=current_time_utc then return 'expired'; end if;
    if not exists(select 1 from public.pets p join public.households h on h.id=p.household_id
      where p.id=prior.pet_id and h.owner_id=acting) then return 'unavailable'; end if;
    next_id:=prior.attempt_id;
    outcome:=case p_action when 'confirm' then 'confirmed' else 'declined' end;
    update public.market_claims set status=outcome where opening_id=p_opening;
  end if;
  insert into everpaw_rehearsal.market_history(opening_id,actor,attempt_id,decision)
    values(p_opening,acting,next_id,outcome);
  return outcome;
end $$;
revoke all on function public.market_demo_action(uuid,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.market_demo_action(uuid,text,uuid,uuid) to authenticated;