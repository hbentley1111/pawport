begin;
do $$
declare
 pet constant uuid:='64297876-f0c5-4f72-98fd-f58f8b7b960d';
 owner_uid uuid; employee uuid; site uuid; opening uuid; attempt uuid; old_attempt uuid;
 moment timestamptz:=date_trunc('minute',now()+interval '3 days');
begin
 select h.owner_id into strict owner_uid from public.pets p join public.households h on h.id=p.household_id where p.id=pet;
 select s.id,m.user_id into strict site,employee from everpaw_rehearsal.sites s join public.service_provider_locations l on l.id=s.id
 join public.service_provider_memberships m on m.organization_id=l.organization_id where m.active and m.role='owner' and l.google_place_id='everpaw_demo_cuts_28027';
 if owner_uid=employee then raise exception 'Need two identities'; end if;
 perform set_config('request.jwt.claim.sub',employee::text,true);
 set local role authenticated;
 if public.linked_demo_change('publish',site,null,moment,'Grooming',8500,10)<>'published' then raise exception 'Publish'; end if;
 reset role;
 select id into strict opening from everpaw_rehearsal.slots x where x.starts=moment and x.site in (select id from public.service_provider_locations where google_place_id='everpaw_demo_cuts_28027');
 perform set_config('request.jwt.claim.sub',owner_uid::text,true);
 set local role authenticated;
 if public.linked_demo_list('sites')<>'[]'::jsonb or public.linked_demo_list('owner','99999')<>'[]'::jsonb then raise exception 'Scope'; end if;
 if not public.linked_demo_list('owner','28027') @> jsonb_build_array(jsonb_build_object('id',opening,'state','open')) then raise exception 'Missing spot'; end if;
 if public.linked_demo_change('claim',opening,gen_random_uuid())<>'unavailable' then raise exception 'Foreign pet'; end if;
 if public.linked_demo_change('claim',opening,pet)<>'held' or public.linked_demo_change('claim',opening,pet)<>'busy' then raise exception 'Atomic hold'; end if;
 select (value->>'request')::uuid into strict attempt from jsonb_array_elements(public.linked_demo_list('owner','28027')) where value->>'id'=opening::text;
 if public.linked_demo_change('confirm',attempt)<>'unavailable' then raise exception 'Self confirm'; end if;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 if public.linked_demo_change('decline',attempt)<>'unavailable' or public.linked_demo_list('provider',null,attempt)<>'[]'::jsonb then raise exception 'Foreign response'; end if;
 perform set_config('request.jwt.claim.sub',employee::text,true);
 if jsonb_array_length(public.linked_demo_list('provider',null,attempt))<>1 or public.linked_demo_list('provider',null,attempt)::text like '%'||pet::text||'%' then raise exception 'Provider visibility'; end if;
 if public.linked_demo_change('decline',attempt)<>'declined' then raise exception 'Decline'; end if;
 old_attempt:=attempt;
 perform set_config('request.jwt.claim.sub',owner_uid::text,true);
 if public.linked_demo_change('claim',opening,pet)<>'held' then raise exception 'Reopen'; end if;
 select (value->>'request')::uuid into strict attempt from jsonb_array_elements(public.linked_demo_list('owner','28027')) where value->>'id'=opening::text;
 perform set_config('request.jwt.claim.sub',employee::text,true);
 if public.linked_demo_change('confirm',old_attempt)<>'unavailable' then raise exception 'Stale link'; end if;
 if public.linked_demo_change('confirm',attempt)<>'confirmed' then raise exception 'Confirmation'; end if;
 if public.linked_demo_change('confirm',attempt)<>'unavailable' then raise exception 'Replay'; end if;
 perform set_config('request.jwt.claim.sub',owner_uid::text,true);
 if not public.linked_demo_list('calendar') @> jsonb_build_array(jsonb_build_object('request',attempt,'state','confirmed')) then raise exception 'Calendar'; end if;
 if not public.linked_demo_list('updates') @> jsonb_build_array(jsonb_build_object('request',attempt,'seen',false)) then raise exception 'Notification'; end if;
 perform public.linked_demo_change('read',attempt);
 if not public.linked_demo_list('updates') @> jsonb_build_array(jsonb_build_object('request',attempt,'seen',true)) then raise exception 'Read'; end if;
 reset role;
end $$;
select 'passed' linked_flow;
rollback;