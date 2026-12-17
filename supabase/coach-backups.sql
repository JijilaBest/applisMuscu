create table public.hybrid_account_backups(user_id uuid not null references auth.users(id) on delete cascade,revision bigint not null,snapshot jsonb not null,created_at timestamptz not null default now(),primary key(user_id,revision));
alter table public.hybrid_account_backups enable row level security;
revoke all on public.hybrid_account_backups from public,anon,authenticated;
grant select on public.hybrid_account_backups to authenticated;
create policy backup_owner_read on public.hybrid_account_backups for select to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create schema if not exists hybrid_private;
revoke all on schema hybrid_private from public,anon,authenticated;
create function hybrid_private.archive_hybrid_account() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and new.revision=old.revision then return new; end if;
 if tg_op='UPDATE' then
 insert into public.hybrid_account_backups(user_id,revision,snapshot,created_at) values(old.user_id,old.revision,old.snapshot,old.updated_at) on conflict do nothing;
 end if;
 insert into public.hybrid_account_backups(user_id,revision,snapshot,created_at) values(new.user_id,new.revision,new.snapshot,new.updated_at) on conflict do nothing;
 delete from public.hybrid_account_backups b where b.user_id=new.user_id and b.revision not in (select revision from public.hybrid_account_backups where user_id=new.user_id order by revision desc limit 10);
 return new;
end $$;
revoke all on function hybrid_private.archive_hybrid_account() from public,anon,authenticated;
create trigger hybrid_archive_snapshot after insert or update on public.hybrid_accounts for each row execute function hybrid_private.archive_hybrid_account();
insert into public.hybrid_account_backups(user_id,revision,snapshot,created_at) select user_id,revision,snapshot,updated_at from public.hybrid_accounts on conflict do nothing;
create table public.hybrid_coach_quota(user_id uuid not null references auth.users(id) on delete cascade,day date not null,calls integer not null default 0,primary key(user_id,day));
alter table public.hybrid_coach_quota enable row level security;
revoke all on public.hybrid_coach_quota from public,anon,authenticated;
grant select,insert,update,delete on public.hybrid_coach_quota to service_role;
create function public.hybrid_coach_reserve(p_user uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 -- Serialize the tiny global quota check. Limit 10 per account, 50 in total daily.
 perform pg_catalog.pg_advisory_xact_lock(8273591);
 delete from public.hybrid_coach_quota where day<(now() at time zone 'UTC')::date-7;
 if (select coalesce(sum(calls),0) from public.hybrid_coach_quota where day=(now() at time zone 'UTC')::date)>=50 then return false;end if;
 insert into public.hybrid_coach_quota(user_id,day,calls) values(p_user,(now() at time zone 'UTC')::date,1) on conflict(user_id,day) do update set calls=public.hybrid_coach_quota.calls+1 where public.hybrid_coach_quota.calls<10 returning calls into n;
 return n is not null;
end $$;
revoke all on function public.hybrid_coach_reserve(uuid) from public,anon,authenticated;
grant execute on function public.hybrid_coach_reserve(uuid) to service_role;
