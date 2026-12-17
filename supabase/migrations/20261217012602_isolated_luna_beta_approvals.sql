create table public.inbox_beta_approvals (
 pet_id uuid primary key references public.pets(id) on delete cascade,
 fixture text not null default 'luna-fictional-v1' check (fixture='luna-fictional-v1'),
 records jsonb not null check (jsonb_typeof(records)='array' and jsonb_array_length(records) between 1 and 50 and octet_length(records::text)<=16000),
 approved_at timestamptz not null default now(),
 check (pet_id='64297876-f0c5-4f72-98fd-f58f8b7b960d'::uuid)
);
alter table public.inbox_beta_approvals enable row level security;
revoke all on public.inbox_beta_approvals from public,anon,authenticated;
grant select on public.inbox_beta_approvals to authenticated;
grant insert(pet_id,records) on public.inbox_beta_approvals to authenticated;
create policy beta_approval_read on public.inbox_beta_approvals for select to authenticated using (exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=pet_id and h.owner_id=(select auth.uid())));
create policy beta_approval_insert on public.inbox_beta_approvals for insert to authenticated with check (exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=pet_id and h.owner_id=(select auth.uid())));