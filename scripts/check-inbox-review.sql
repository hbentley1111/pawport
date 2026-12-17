begin;
-- EverPaw-Dev only. Exercise owner and unrelated user policies with a synthetic row.
do $$
declare
  test_id uuid;
  owner_uid uuid;
  mail uuid;
begin
  select e.id,h.owner_id into strict mail,owner_uid from public.inbound_emails e
    join public.pets p on e.pet_id=p.id join public.households h on h.id=p.household_id
    join public.inbox_attachments a on a.email_id=e.id
    where p.id='64297876-f0c5-4f72-98fd-f58f8b7b960d'
    and a.sha256='b08668a3613af1be3c8b9f8fdc4d6334672bfd30ec2c6d205526f5a172814110' and a.scan_status='quarantined';
  insert into public.inbox_extractions(email_id,extracted,identity_status)
    values(mail,'{"synthetic":true}','match') returning id into test_id;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
  set local role authenticated;
  if exists(select 1 from public.inbox_extractions where id=test_id) then raise exception 'Foreign read'; end if;
  update public.inbox_extractions set review_status='rejected' where id=test_id;
  if found then raise exception 'Foreign write'; end if;
  perform set_config('request.jwt.claim.sub',owner_uid::text,true);
  begin
    update public.inbox_extractions set review_status='accepted' where id=test_id;
    raise exception 'Missing rejection';
  exception when insufficient_privilege then null;
  end;
  update public.inbox_extractions set review_status='rejected' where id=test_id;
  if not found then raise exception 'Owner rejection failed'; end if;
  reset role;
end $$;
select 'policy checks passed' as result;
rollback;