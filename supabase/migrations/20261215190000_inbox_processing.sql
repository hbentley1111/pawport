begin;
create table public.inbox_attachments (
 id uuid primary key default gen_random_uuid(),
 email_id uuid not null references public.inbound_emails(id) on delete cascade,
 object_path text not null unique,
 filename text not null,
 mime_type text not null check(mime_type in ('application/pdf','image/jpeg','image/png')),
 byte_size integer not null check(byte_size between 1 and 4000000),
 sha256 text not null check(sha256 ~ '^[0-9a-f]{64}$'),
 scan_status text not null default 'quarantined' check(scan_status in ('quarantined','clean','rejected')),
 unique(email_id,sha256)
);
create table public.inbox_processing_jobs (
 id uuid primary key default gen_random_uuid(),
 email_id uuid not null unique references public.inbound_emails(id) on delete cascade,
 status text not null default 'queued' check(status in ('queued','processing','review_required','failed')),
 attempts integer not null default 0,
 created_at timestamptz not null default now()
);
create table public.inbox_extractions (
 id uuid primary key default gen_random_uuid(),
 email_id uuid not null unique references public.inbound_emails(id) on delete cascade,
 extracted jsonb not null check(jsonb_typeof(extracted)='object'),
 identity_status text not null check(identity_status in ('match','mismatch','unknown')),
 review_status text not null default 'pending' check(review_status in ('pending','accepted','rejected')),
 created_at timestamptz not null default now()
);
alter table public.inbox_attachments enable row level security;
alter table public.inbox_processing_jobs enable row level security;
alter table public.inbox_extractions enable row level security;
revoke all on public.inbox_attachments,public.inbox_processing_jobs,public.inbox_extractions from public,anon,authenticated;
grant select on public.inbox_attachments,public.inbox_processing_jobs,public.inbox_extractions to authenticated;
grant update(review_status) on public.inbox_extractions to authenticated;
grant all on public.inbox_attachments,public.inbox_processing_jobs,public.inbox_extractions to service_role;
create policy attachment_owner on public.inbox_attachments for select to authenticated using(exists(select 1 from public.inbound_emails e where e.id=email_id));
create policy job_owner on public.inbox_processing_jobs for select to authenticated using(exists(select 1 from public.inbound_emails e where e.id=email_id));
create policy extraction_owner on public.inbox_extractions for select to authenticated using(exists(select 1 from public.inbound_emails e where e.id=email_id));
create policy extraction_review on public.inbox_extractions for update to authenticated using(review_status='pending' and exists(select 1 from public.inbound_emails e where e.id=email_id)) with check(review_status in ('accepted','rejected') and (review_status='rejected' or identity_status='match') and exists(select 1 from public.inbound_emails e where e.id=email_id));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('inbox-quarantine','inbox-quarantine',false,4000000,array['application/pdf','image/jpeg','image/png']);
create policy inbox_quarantine_no_client on storage.objects as restrictive for all to anon,authenticated using(bucket_id<>'inbox-quarantine') with check(bucket_id<>'inbox-quarantine');
commit;