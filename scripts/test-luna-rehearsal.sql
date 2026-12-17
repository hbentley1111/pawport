-- Development only, before a persistent practice import. No fixture data is committed.
begin;
do $$
declare
  person uuid;
  first_result jsonb;
  second_result jsonb;
begin
 select h.owner_id into strict person from public.pets p join public.households h on h.id=p.household_id where p.id='64297876-f0c5-4f72-98fd-f58f8b7b960d';
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 set local role authenticated;
 begin
   perform public.luna_rehearsal(true);
   raise exception 'Foreign import permitted';
 exception when insufficient_privilege then null;
 end;
 perform set_config('request.jwt.claim.sub',person::text,true);
 if public.luna_rehearsal(false)->>'status' is distinct from 'confirmation_required' then raise exception 'No confirmation required'; end if;
 first_result:=public.luna_rehearsal(true);
 second_result:=public.luna_rehearsal(true);
 if first_result->>'status' is distinct from 'simulated' or first_result is distinct from second_result or jsonb_array_length(first_result->'records')<>2 then raise exception 'Import test failed'; end if;
 begin
   perform 1 from everpaw_rehearsal.imports;
   raise exception 'Direct access permitted';
 exception when insufficient_privilege then null;
 end;
 reset role;
 if (select count(*) from everpaw_rehearsal.imports)<>1 or (select count(*) from everpaw_rehearsal.vaccinations)<>2 then raise exception 'Unexpected row count'; end if;
end $$;
select 'owner, foreign user, direct access, repeat import and row counts passed' as checks;
rollback;
