begin;
do $$
declare
 pet constant uuid:='64297876-f0c5-4f72-98fd-f58f8b7b960d';
 acting uuid;
 slot uuid;
 old_id uuid;
 live_id uuid;
begin
 select h.owner_id into strict acting from public.households h join public.pets p on p.household_id=h.id where p.id=pet;
 insert into public.market_openings(owner_id,provider,service,postal_code,starts_at,price_cents,discount)
 values(acting,'Demo','Grooming','28027',now()+interval '1 day',8500,10) returning id into slot;
 set local role anon;
 begin
   perform public.market_demo_action(slot,'hold',pet);
   raise exception 'Anonymous claim permitted';
 exception when insufficient_privilege then null; end;
 reset role;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 set local role authenticated;
 begin
   perform public.market_demo_action(slot,'hold',pet);
   raise exception 'Foreign claim permitted';
 exception when insufficient_privilege then null; end;
 perform set_config('request.jwt.claim.sub',acting::text,true);
 begin
   insert into public.market_claims(opening_id,user_id,pet_id,created_at) values(slot,acting,pet,now()+interval '1 hour');
   raise exception 'Spoofed clock permitted';
 exception when insufficient_privilege then null; end;
 begin
   perform public.market_demo_action(slot,'hold',gen_random_uuid());
   raise exception 'Invalid pet permitted';
 exception when insufficient_privilege then null; end;
 if public.market_demo_action(slot,'hold',pet)<>'held' then raise exception 'First hold'; end if;
 begin
   update public.market_claims set status='confirmed' where opening_id=slot;
   raise exception 'Direct confirmation permitted';
 exception when insufficient_privilege then null; end;
 begin
   perform 1 from everpaw_rehearsal.market_history;
   raise exception 'History exposed';
 exception when insufficient_privilege then null; end;
 select attempt_id into strict old_id from public.market_claims where opening_id=slot;
 perform public.market_demo_action(slot,'hold',pet);
 if not exists(select 1 from public.market_claims where opening_id=slot and attempt_id=old_id) then raise exception 'Duplicate hold reset'; end if;
 if public.market_demo_action(slot,'decline',null,old_id)<>'declined' then raise exception 'Decline'; end if;
 perform public.market_demo_action(slot,'hold',pet);
 if public.market_demo_action(slot,'confirm',null,old_id)<>'stale' then raise exception 'Replay'; end if;
 select attempt_id into strict old_id from public.market_claims where opening_id=slot;
 reset role;
 update public.market_claims set created_at=now()-interval '11 minutes' where opening_id=slot;
 set local role authenticated;
 if public.market_demo_action(slot,'confirm',null,old_id)<>'expired' then raise exception 'Timeout'; end if;
 perform public.market_demo_action(slot,'hold',pet);
 select attempt_id into strict live_id from public.market_claims where opening_id=slot;
 if live_id=old_id or public.market_demo_action(slot,'confirm',null,live_id)<>'confirmed' then raise exception 'Reopen'; end if;
 if public.market_demo_action(slot,'confirm',null,live_id)<>'stale' then raise exception 'Reused decision'; end if;
 if public.market_demo_action(slot,'hold',pet)<>'booked' then raise exception 'Double book'; end if;
 reset role;
 if (select count(*) from everpaw_rehearsal.market_history where opening_id=slot)<>6 then raise exception 'History'; end if;
 update public.market_openings set starts_at=now()-interval '1 minute' where id=slot;
 set local role authenticated;
 if public.market_demo_action(slot,'hold',pet)<>'closed' then raise exception 'Past appointment available'; end if;
 reset role;
end $$;
select 'passed' as private_market_test;
rollback;
