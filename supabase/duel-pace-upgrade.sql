-- Add pace aggregates to the existing mutual-friend daily statistics only.
alter table public.hybrid_duel_daily
 add column if not exists run_paced_km numeric not null default 0,
 add column if not exists run_paced_minutes numeric not null default 0,
 add column if not exists bike_paced_km numeric not null default 0,
 add column if not exists bike_paced_minutes numeric not null default 0,
 add column if not exists swim_paced_m numeric not null default 0,
 add column if not exists swim_paced_minutes numeric not null default 0;
create or replace function public.hybrid_refresh_duel_daily()
 returns trigger language plpgsql security invoker set search_path to '' as $function$
begin
 if new.user_id is distinct from (select auth.uid()) and current_user <> 'service_role' then return new; end if;
 if not exists(select 1 from public.hybrid_social_profiles where user_id=new.user_id) then return new; end if;
 delete from public.hybrid_duel_daily where user_id=new.user_id;
 insert into public.hybrid_duel_daily(user_id,day,sessions,minutes,run_km,bike_km,swim_m,strength_sessions,volume,reps,run_paced_km,run_paced_minutes,bike_paced_km,bike_paced_minutes,swim_paced_m,swim_paced_minutes)
 select new.user_id,(a->>'date')::date,count(*)::integer,sum((a->>'minutes')::numeric),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Course'),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Vélo'),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Natation'),0),
 count(*) filter(where a->>'sport'='Force')::integer,
 coalesce(sum(s.volume) filter(where a->>'sport'='Force'),0),coalesce(sum(s.reps) filter(where a->>'sport'='Force'),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Course' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'minutes')::numeric) filter(where a->>'sport'='Course' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Vélo' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'minutes')::numeric) filter(where a->>'sport'='Vélo' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Natation' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'minutes')::numeric) filter(where a->>'sport'='Natation' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0)
 from public.hybrid_accounts h cross join lateral jsonb_array_elements(coalesce(h.snapshot->'activities','[]'::jsonb)) a
 cross join lateral (select coalesce(sum(case when coalesce(x->>'mode','external')='external' then (x->>'reps')::numeric*(x->>'weight')::numeric else 0 end),0) volume,coalesce(sum((x->>'reps')::numeric),0) reps from jsonb_array_elements(coalesce(a->'strengthSets','[]'::jsonb)) x) s
 where h.user_id=new.user_id
 group by (a->>'date')::date;
 return new;
end $function$;
-- Refresh existing shared aggregates without touching account snapshots.
insert into public.hybrid_duel_daily(user_id,day,sessions,minutes,run_km,bike_km,swim_m,strength_sessions,volume,reps,run_paced_km,run_paced_minutes,bike_paced_km,bike_paced_minutes,swim_paced_m,swim_paced_minutes)
select h.user_id,(a->>'date')::date,count(*)::integer,sum((a->>'minutes')::numeric),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Course'),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Vélo'),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Natation'),0),
 count(*) filter(where a->>'sport'='Force')::integer,
 coalesce(sum(s.volume) filter(where a->>'sport'='Force'),0),coalesce(sum(s.reps) filter(where a->>'sport'='Force'),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Course' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'minutes')::numeric) filter(where a->>'sport'='Course' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Vélo' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'minutes')::numeric) filter(where a->>'sport'='Vélo' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'distance')::numeric) filter(where a->>'sport'='Natation' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0),
 coalesce(sum((a->>'minutes')::numeric) filter(where a->>'sport'='Natation' and (a->>'distance')::numeric>0 and (a->>'minutes')::numeric>0),0)
 from public.hybrid_accounts h join public.hybrid_social_profiles p on p.user_id=h.user_id
 cross join lateral jsonb_array_elements(coalesce(h.snapshot->'activities','[]'::jsonb)) a
 cross join lateral (select coalesce(sum(case when coalesce(x->>'mode','external')='external' then (x->>'reps')::numeric*(x->>'weight')::numeric else 0 end),0) volume,coalesce(sum((x->>'reps')::numeric),0) reps from jsonb_array_elements(coalesce(a->'strengthSets','[]'::jsonb)) x) s
 group by h.user_id,(a->>'date')::date
 on conflict(user_id,day) do update set sessions=excluded.sessions,minutes=excluded.minutes,run_km=excluded.run_km,bike_km=excluded.bike_km,swim_m=excluded.swim_m,strength_sessions=excluded.strength_sessions,volume=excluded.volume,reps=excluded.reps,run_paced_km=excluded.run_paced_km,run_paced_minutes=excluded.run_paced_minutes,bike_paced_km=excluded.bike_paced_km,bike_paced_minutes=excluded.bike_paced_minutes,swim_paced_m=excluded.swim_paced_m,swim_paced_minutes=excluded.swim_paced_minutes;
