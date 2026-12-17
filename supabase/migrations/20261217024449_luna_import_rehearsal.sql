-- Fictional fixture only. No attachment or health-record write path.
create schema everpaw_rehearsal;
revoke all on schema everpaw_rehearsal from public, anon, authenticated;
create table everpaw_rehearsal.imports (
  pet_id uuid primary key references public.inbox_beta_approvals(pet_id) on delete cascade,
  actor uuid not null,
  approval_time timestamptz not null,
  imported_at timestamptz not null default clock_timestamp(),
  source_digest text not null check (source_digest='b08668a3613af1be3c8b9f8fdc4d6334672bfd30ec2c6d205526f5a172814110'),
  original_rows jsonb not null,
  approved_rows jsonb not null,
  check (pet_id='64297876-f0c5-4f72-98fd-f58f8b7b960d')
);
create table everpaw_rehearsal.vaccinations (
  pet_id uuid references everpaw_rehearsal.imports(pet_id) on delete cascade,
  vaccine text not null check (vaccine in ('Rabies','FVRCP')),
  administered date not null check (administered='2026-12-16'),
  due date not null check (due='2027-12-16'),
  primary key(pet_id,vaccine,administered)
);
alter table everpaw_rehearsal.imports enable row level security;
alter table everpaw_rehearsal.vaccinations enable row level security;
revoke all on all tables in schema everpaw_rehearsal from public, anon, authenticated;

create function public.luna_rehearsal(p_confirm boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  target constant uuid := '64297876-f0c5-4f72-98fd-f58f8b7b960d';
  source constant jsonb := '[{"name":"Rabies","date":"2026-12-16","due":"2027-12-16"},{"name":"FVRCP","date":"2026-12-16","due":"2027-12-16"}]';
  saved public.inbox_beta_approvals%rowtype;
  patient public.pets%rowtype;
  result jsonb;
begin
  if auth.uid() is null then raise exception 'Unavailable' using errcode='42501'; end if;
  select p.* into patient from public.pets p join public.households h on h.id=p.household_id
    where p.id=target and h.owner_id=auth.uid() for share of p,h;
  if not found then raise exception 'Unavailable' using errcode='42501'; end if;
  if lower(trim(patient.name)) is distinct from 'luna' or
     coalesce(lower(trim(patient.species)),'') not in ('cat','feline') or
     lower(trim(patient.breed)) is distinct from 'domestic shorthair' or
     patient.birth_date is distinct from date '2023-08-20' then
    return jsonb_build_object('status','identity_conflict');
  end if;
  select * into saved from public.inbox_beta_approvals where pet_id=target and fixture='luna-fictional-v1' for update;
  if not found then return jsonb_build_object('status','missing_approval'); end if;
  if jsonb_array_length(saved.records) not between 1 and 2
      or exists (select 1 from jsonb_array_elements(saved.records) r where not exists
        (select 1 from jsonb_array_elements(source) s where s.value=r.value))
      or (select count(distinct r.value) from jsonb_array_elements(saved.records) r)<>jsonb_array_length(saved.records)
      then return jsonb_build_object('status','needs_review'); end if;
  if exists (select 1 from everpaw_rehearsal.imports i where i.pet_id=target and
     (i.approved_rows<>saved.records or i.approval_time<>saved.approved_at or i.actor<>auth.uid()))
     then return jsonb_build_object('status','needs_review'); end if;
  if p_confirm is true then
    insert into everpaw_rehearsal.imports(pet_id,actor,approval_time,source_digest,original_rows,approved_rows)
      values(target,auth.uid(),saved.approved_at,'b08668a3613af1be3c8b9f8fdc4d6334672bfd30ec2c6d205526f5a172814110',source,saved.records)
      on conflict(pet_id) do nothing;
    if found then
      insert into everpaw_rehearsal.vaccinations(pet_id,vaccine,administered,due)
        select target,r->>'name',(r->>'date')::date,(r->>'due')::date from jsonb_array_elements(saved.records) r;
    end if;
  end if;
  select jsonb_agg(jsonb_build_object('name',vaccine,'date',administered,'due',due) order by vaccine)
    into result from everpaw_rehearsal.vaccinations where pet_id=target;
  if result is null then return jsonb_build_object('status','confirmation_required'); end if;
  return jsonb_build_object('status','simulated','records',result);
end $$;
revoke all on function public.luna_rehearsal(boolean) from public, anon, authenticated;
grant execute on function public.luna_rehearsal(boolean) to authenticated;