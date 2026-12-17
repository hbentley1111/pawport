-- EverPaw-Dev only. No verification or publication of the fictional business.
insert into public.service_provider_locations(organization_id,google_place_id)
select id,'everpaw_demo_cuts_28027' from public.service_provider_organizations
where name='Cuts Grooming Studio — Demo' and status='active'
and not exists(select 1 from public.service_provider_locations where google_place_id='everpaw_demo_cuts_28027');
insert into everpaw_rehearsal.sites(id,zip)
select l.id,'28027' from public.service_provider_locations l join public.service_provider_organizations o on o.id=l.organization_id
where google_place_id='everpaw_demo_cuts_28027' and o.name='Cuts Grooming Studio — Demo' on conflict do nothing;