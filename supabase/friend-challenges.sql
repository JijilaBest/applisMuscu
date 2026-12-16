-- Accepted friend challenges; no access outside reciprocal friendship.
create table public.hybrid_matches (
 id uuid primary key default gen_random_uuid(),
 creator_id uuid not null references public.hybrid_social_profiles(user_id) on delete cascade,
 friend_id uuid not null references public.hybrid_social_profiles(user_id) on delete cascade,
 mode text not null check(mode in ('custom','coop','champion','revelation','surprise')),
 metric text not null check(metric in ('run','swim','bike','strength','days','multi')),
 target numeric not null default 0 check(target>=0 and target<=100000),
 duration_days integer not null check(duration_days between 7 and 90),
 status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled','finished')),
 created_at timestamptz not null default now(),
 starts_on date, ends_on date, closed_at timestamptz,
 result jsonb,
 check(creator_id<>friend_id)
);
create index hybrid_matches_creator on public.hybrid_matches(creator_id,created_at desc);
create index hybrid_matches_friend on public.hybrid_matches(friend_id,created_at desc);
alter table public.hybrid_matches enable row level security;
revoke all on public.hybrid_matches from public,anon,authenticated;
grant select on public.hybrid_matches to authenticated;
grant insert(creator_id,friend_id,mode,metric,target,duration_days) on public.hybrid_matches to authenticated;
grant update(status) on public.hybrid_matches to authenticated;
create policy matches_read on public.hybrid_matches for select to authenticated using (
 coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (select auth.uid()) in (creator_id,friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=creator_id and f.following_id=friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=friend_id and f.following_id=creator_id));
create policy matches_insert on public.hybrid_matches for insert to authenticated with check (
 coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and creator_id=(select auth.uid()) and status='pending'
 and exists(select 1 from public.hybrid_follows f where f.follower_id=creator_id and f.following_id=friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=friend_id and f.following_id=creator_id));
create policy matches_update on public.hybrid_matches for update to authenticated using (
 coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (select auth.uid()) in (creator_id,friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=creator_id and f.following_id=friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=friend_id and f.following_id=creator_id))
 with check (coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (select auth.uid()) in (creator_id,friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=creator_id and f.following_id=friend_id)
 and exists(select 1 from public.hybrid_follows f where f.follower_id=friend_id and f.following_id=creator_id));

-- INVOKER helpers see only existing RLS-authorized daily aggregates.
create function public.hybrid_match_totals(p_user uuid,p_from date,p_to date) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('run',coalesce(sum(run_km),0),'swim',coalesce(sum(swim_m),0),'bike',coalesce(sum(bike_km),0),
 'strength',coalesce(sum(strength_sessions),0),'days',count(*) filter(where sessions>0),
 'sessions',coalesce(sum(sessions),0),'volume',coalesce(sum(volume),0),
 'runpace',round(60*sum(run_paced_minutes)/nullif(sum(run_paced_km),0)),
 'swimpace',round(6000*sum(swim_paced_minutes)/nullif(sum(swim_paced_m),0)),
 'bikespeed',round(60*sum(bike_paced_km)/nullif(sum(bike_paced_minutes),0),1))
 from public.hybrid_duel_daily where user_id=p_user and day between p_from and p_to
$$;
revoke all on function public.hybrid_match_totals(uuid,date,date) from public,anon;
grant execute on function public.hybrid_match_totals(uuid,date,date) to authenticated;
create function public.hybrid_match_score(p_id uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare m public.hybrid_matches%rowtype; a jsonb; b jsonb; pa jsonb; pb jsonb; x numeric; y numeric; l integer:=0; r integer:=0; ties integer:=0; pending integer:=0; k text; outcome text; cutoff date; rounds jsonb:='[]'::jsonb;
begin
 select * into m from public.hybrid_matches where id=p_id;
 if not found or m.status not in ('accepted','finished') then return null; end if;
 if m.status='finished' then return m.result; end if;
 cutoff:=least(m.ends_on,(now() at time zone 'Europe/Paris')::date);
 a:=public.hybrid_match_totals(m.creator_id,m.starts_on,cutoff);
 b:=public.hybrid_match_totals(m.friend_id,m.starts_on,cutoff);
 if m.mode='champion' then
  foreach k in array array['sessions','run','runpace','swim','swimpace','bike','bikespeed','strength','volume'] loop
   x:=(a->>k)::numeric;y:=(b->>k)::numeric;
   if k in ('run','bike') then x:=round(x,2);y:=round(y,2);elsif k in ('swim','volume') then x:=round(x);y:=round(y);end if;
   if x is null or y is null or (x=0 and y=0) then pending:=pending+1;outcome:='none';
   elsif x=y then ties:=ties+1;outcome:='tie';
   elsif (k in ('runpace','swimpace') and x<y) or (k not in ('runpace','swimpace') and x>y) then l:=l+1;outcome:='creator';
   else r:=r+1;outcome:='friend';end if;
   rounds:=rounds||jsonb_build_array(jsonb_build_object('metric',k,'left',x,'right',y,'outcome',outcome));
  end loop;
  x:=l;y:=r;
  outcome:=case when l+r+ties=0 then 'none' when l=r then 'tie' when l>r then 'creator' else 'friend' end;
 elsif m.mode='revelation' then
  -- Same elapsed number of days in the immediately preceding reference window.
  pa:=public.hybrid_match_totals(m.creator_id,m.starts_on-m.duration_days,cutoff-m.duration_days);
  pb:=public.hybrid_match_totals(m.friend_id,m.starts_on-m.duration_days,cutoff-m.duration_days);
  x:=round(100*((a->>'days')::numeric-(pa->>'days')::numeric)/nullif((pa->>'days')::numeric,0),1);
  y:=round(100*((b->>'days')::numeric-(pb->>'days')::numeric)/nullif((pb->>'days')::numeric,0),1);
  outcome:=case when cutoff<m.starts_on or x is null or y is null then 'none' when x=y then 'tie' when x>y then 'creator' else 'friend' end;
 elsif m.mode='coop' then
  x:=(a->>m.metric)::numeric;y:=(b->>m.metric)::numeric;
  outcome:=case when x+y>=m.target then 'together' else 'none' end;
 else
  x:=(a->>m.metric)::numeric;y:=(b->>m.metric)::numeric;
  -- Cap both at the agreed target; no advantage to exceeding it.
  outcome:=case when x>=m.target and y>=m.target then 'tie' when x>=m.target then 'creator' when y>=m.target then 'friend' else 'none' end;
 end if;
 return jsonb_build_object('left',x,'right',y,'outcome',outcome,'ties',ties,'pending',pending,'rounds',rounds);
end $$;
revoke all on function public.hybrid_match_score(uuid) from public,anon;
grant execute on function public.hybrid_match_score(uuid) to authenticated;
create function public.hybrid_match_guard() returns trigger
language plpgsql security invoker set search_path='' as $$
declare uid uuid:=(select auth.uid()); today date:=(now() at time zone 'Europe/Paris')::date; idx integer;
begin
 if tg_op='INSERT' then
  if uid is distinct from new.creator_id then raise exception 'not permitted'; end if;
  new.status:='pending';new.created_at:=now();new.starts_on:=null;new.ends_on:=null;new.closed_at:=null;new.result:=null;
  if new.mode='champion' then new.metric:='multi';new.target:=0;new.duration_days:=30;
  elsif new.mode='revelation' then new.metric:='days';new.target:=0;new.duration_days:=30;
  elsif new.mode='surprise' then
   idx:=mod(extract(week from today)::integer,4)+1;
   new.metric:=(array['run','swim','bike','days'])[idx];new.target:=(array[10,1000,20,3])[idx];new.duration_days:=7;
  else
   if new.metric not in ('run','swim','bike','strength','days') or new.target<=0 or new.target='NaN'::numeric then raise exception 'invalid target';end if;
   if new.metric in ('days','strength') and new.target<>trunc(new.target) then raise exception 'invalid target';end if;
   if new.metric='days' and new.target>new.duration_days*(case when new.mode='coop' then 2 else 1 end) then raise exception 'invalid target';end if;
  end if;
  return new;
 end if;
 if uid is null or uid not in (old.creator_id,old.friend_id) then raise exception 'not permitted';end if;
 if old.status='pending' and new.status='accepted' and uid=old.friend_id and old.created_at>now()-interval '7 days' then
  new.starts_on:=today+1;new.ends_on:=today+old.duration_days;return new;
 elsif old.status='pending' and ((new.status='declined' and uid=old.friend_id) or (new.status='cancelled' and uid=old.creator_id)) then return new;
 elsif old.status='accepted' and new.status='cancelled' then return new;
 elsif old.status='accepted' and new.status='finished' and today>old.ends_on+1 then
  new.result:=public.hybrid_match_score(old.id);new.closed_at:=now();return new;
 end if;
 raise exception 'invalid transition';
end $$;
revoke all on function public.hybrid_match_guard() from public,anon;
grant execute on function public.hybrid_match_guard() to authenticated;
create trigger hybrid_match_guard before insert or update on public.hybrid_matches for each row execute function public.hybrid_match_guard();
