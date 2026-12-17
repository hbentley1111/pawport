-- No reviewed incoming files can be accepted until screening and identity checks are wired into a protected import transaction.
alter policy extraction_review on public.inbox_extractions
  using (review_status = 'pending' and exists (
    select 1 from public.inbound_emails e where e.id = inbox_extractions.email_id
  ))
  with check (review_status = 'rejected' and exists (
    select 1 from public.inbound_emails e where e.id = inbox_extractions.email_id
  ));