-- Additive only. Apply to isolated development database first.
begin;
create table public.pet_email_aliases (
 pet_id uuid primary key references public.pets(id) on delete cascade,
 token uuid not null unique default gen_random_uuid(),
 created_at timestamptz not null default now()
);
create table public.inbound_emails (
 id uuid primary key default gen_random_uuid(),
 pet_id uuid not null references public.pets(id) on delete cascade,
 message_key text not null,
 sender text not null,
 subject text not null,
 body text not null default '',
 simulated boolean not null default true,
 status text not null default 'review_required' check(status in ('review_required','approved','dismissed')),
 received_at timestamptz not null default now(),
 unique(pet_id,message_key)
);
create index inbound_emails_pet_received on public.inbound_emails(pet_id,received_at desc);
alter table public.pet_email_aliases enable row level security;
alter table public.inbound_emails enable row level security;
revoke all on public.pet_email_aliases,public.inbound_emails from public,anon,authenticated;
grant select,insert(pet_id) on public.pet_email_aliases to authenticated;
grant select,insert(pet_id,message_key,sender,subject,body),update(status) on public.inbound_emails to authenticated;
grant select,insert,update,delete on public.pet_email_aliases,public.inbound_emails to service_role;
create policy alias_read on public.pet_email_aliases for select to authenticated using (exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=pet_email_aliases.pet_id and h.owner_id=(select auth.uid())));
create policy alias_create on public.pet_email_aliases for insert to authenticated with check (exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=pet_email_aliases.pet_id and h.owner_id=(select auth.uid())));
create policy inbox_read on public.inbound_emails for select to authenticated using (exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=inbound_emails.pet_id and h.owner_id=(select auth.uid())));
create policy inbox_simulate on public.inbound_emails for insert to authenticated with check (simulated and status='review_required' and exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=inbound_emails.pet_id and h.owner_id=(select auth.uid())));
create policy inbox_review on public.inbound_emails for update to authenticated using (simulated and status='review_required' and exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=inbound_emails.pet_id and h.owner_id=(select auth.uid()))) with check (simulated and status in ('approved','dismissed') and exists(select 1 from public.pets p join public.households h on h.id=p.household_id where p.id=inbound_emails.pet_id and h.owner_id=(select auth.uid())));
commit;
