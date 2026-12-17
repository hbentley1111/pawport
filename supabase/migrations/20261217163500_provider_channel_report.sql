create function public.provider_channel_report()
returns jsonb language sql stable security definer set search_path='' as $$
 with source as (
 select s.id, s.service,p.campaign,p.title,
 case when p.slot is null then 'openings' else 'marketing' end as channel,
 case when s.starts>now() then -1 else
 ((now() at time zone 'America/New_York')::date-(s.starts at time zone 'America/New_York')::date)/7 end as week,
 r.state,v.paid_at,round(s.cents*(100-s.discount)/100.0) as price,s.cents
 from everpaw_rehearsal.slots s
 left join everpaw_rehearsal.promo p on p.slot=s.id
 left join lateral (
 select x.id,x.state from everpaw_rehearsal.requests x where x.slot=s.id
 and (x.state='confirmed' or (x.state='pending' and x.expires>now()))
 order by (x.state='confirmed') desc,x.changed desc limit 1
 ) r on true
 left join everpaw_rehearsal.visit_log v on v.request_id=r.id and r.state='confirmed'
 where auth.uid() is not null and everpaw_rehearsal.scheduler(s.site)
 and s.cancelled_at is null and (s.starts at time zone 'America/New_York')::date >= (now() at time zone 'America/New_York')::date-83
 ), grouped as (
 select channel,week,campaign,title,service,count(*) as listed,
 count(*) filter(where state='confirmed') as booked,
 count(*) filter(where state='pending') as held,
 count(paid_at) as paid,
 coalesce(sum(price) filter(where paid_at is not null),0) as sales,
 coalesce(sum(cents-price) filter(where paid_at is not null),0) as savings,
 coalesce(sum(price) filter(where state='confirmed' and week=-1),0) as upcoming
 from source group by channel,week,campaign,title,service
 )
 select coalesce(jsonb_agg(to_jsonb(g) order by week,channel,service),'[]'::jsonb) from grouped g
$$;
revoke all on function public.provider_channel_report() from public,anon,authenticated;
grant execute on function public.provider_channel_report() to authenticated;