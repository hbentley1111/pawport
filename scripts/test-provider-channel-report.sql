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
 perform public.demo_promotions('publish',jsonb_build_object('site',site,'title','Holiday groom','price',8500,'discount',20,'radius',50,'service','Grooming','audience','nearby','times',jsonb_build_array(moment,moment+interval '1 hour')));
 reset role;
 select id into strict opening from everpaw_rehearsal.slots x where starts=moment and cancelled_at is null and x.site in (select id from public.service_provider_locations where google_place_id='everpaw_demo_cuts_28027');
 perform set_config('request.jwt.claim.sub',owner_uid::text,true);
 set local role authenticated;
 if public.demo_promotions('alerts')<>'[]' or public.demo_promotions('stats')<>'[]' then raise exception 'Consent';end if;
 if not public.demo_promotions('browse') @> jsonb_build_array(jsonb_build_object('id',opening)) or public.linked_demo_list('owner','28027') @> jsonb_build_array(jsonb_build_object('id',opening)) then raise exception 'Separation';end if;
 perform public.demo_promotions('save','{"zip":"28027","nearby":true,"returning":false,"radius":50,"category":"Grooming"}');
 if not public.demo_promotions('alerts') @> jsonb_build_array(jsonb_build_object('id',opening)) then raise exception 'Opt in';end if;
 perform public.demo_promotions('mute',jsonb_build_object('site',site));
 if public.demo_promotions('alerts') @> jsonb_build_array(jsonb_build_object('id',opening)) then raise exception 'Mute';end if;
 perform public.demo_promotions('off');
 if public.linked_demo_change('claim',opening,pet)<>'held' then raise exception 'Claim';end if;
 select (value->>'request')::uuid into strict attempt from jsonb_array_elements(public.linked_demo_list('owner','28027')) where value->>'id'=opening::text;
 perform set_config('request.jwt.claim.sub',employee::text,true);
 if public.linked_demo_change('confirm',attempt)<>'confirmed' then raise exception 'Confirm';end if;
 reset role;
 update everpaw_rehearsal.slots set starts=now()-interval '1 day' where id=opening;
 set local role authenticated;
 perform public.demo_visit_log('paid',attempt);
 if not public.demo_promotions('stats') @> '[{"title":"Holiday groom","slots":2,"bookings":1,"redeemed":1,"sales":6800}]' then raise exception 'Sales';end if;
 if public.linked_demo_change('publish',site,null,moment+interval '4 hours','Bath',5000,0)<>'published' then raise exception 'Opening';end if;
 if not public.provider_channel_report() @> '[{"channel":"marketing","week":0,"title":"Holiday groom","paid":1,"sales":6800,"savings":1700},{"channel":"openings","service":"Bath","week":-1,"sales":0}]' then raise exception 'Channel totals';end if;
 perform set_config('request.jwt.claim.sub',owner_uid::text,true);
 if public.provider_channel_report()<>'[]' then raise exception 'Report leak';end if;
 reset role;
end $$;
select 'passed' offers;
rollback;