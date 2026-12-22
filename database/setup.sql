-- Campus backend. Safe to rerun; does not touch any original Supabase tables.
begin;
create table if not exists public.campus_meta_v1 (
  id smallint primary key check(id=1),
  version bigint not null default 0,
  initialized boolean not null default false,
  properties jsonb not null default '{"SKOOL_REV":"1"}'::jsonb
);
insert into public.campus_meta_v1(id) values(1) on conflict do nothing;
create table if not exists public.campus_records_v1 (
  collection text not null check(collection in ('users','tasks','comments','messages','sessions','queries','media','calendar','groups','stars','calendar_rules','annotations','brands','scheduled','video_feedback','attendance','invoices','website_chat_views')),
  id text not null,
  value jsonb not null check(jsonb_typeof(value)='object' and value->>'id'=id),
  position bigint generated always as identity,
  primary key(collection,id)
);
create table if not exists public.campus_cache_v1 (
  key text primary key, value text not null, expires bigint not null
);
create index if not exists campus_cache_expiry_v1 on public.campus_cache_v1(expires);
alter table public.campus_meta_v1 enable row level security;
alter table public.campus_records_v1 enable row level security;
alter table public.campus_cache_v1 enable row level security;
revoke all on public.campus_meta_v1,public.campus_records_v1,public.campus_cache_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.campus_meta_v1,public.campus_records_v1,public.campus_cache_v1 to service_role;
grant usage,select on sequence public.campus_records_v1_position_seq to service_role;

-- Single consistent read snapshot. No secret or plaintext credentials are stored here.
create or replace function public.campus_snapshot_v1() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
   'version',m.version,'initialized',m.initialized,'properties',m.properties,
   'records',coalesce((select jsonb_object_agg(collection,items) from
       (select collection,jsonb_agg(value order by position) as items from public.campus_records_v1 group by collection) q),'{}'::jsonb),
   'cache',coalesce((select jsonb_object_agg(key,jsonb_build_object('value',value,'expires',expires))
       from public.campus_cache_v1 where expires>(extract(epoch from statement_timestamp())*1000)::bigint),'{}'::jsonb)
 ) from public.campus_meta_v1 m where m.id=1;
$$;

-- Optimistic concurrency: one writer commits an entire action atomically.
-- Never mark this function SECURITY DEFINER. Only the server key can call it.
create or replace function public.campus_commit_v1(p_version bigint,p_changes jsonb,p_cache jsonb,p_properties jsonb,p_initialize boolean default false)
returns boolean language plpgsql security invoker set search_path='' as $$
declare current_version bigint; ready boolean; item jsonb;
begin
 select version,initialized into current_version,ready from public.campus_meta_v1 where id=1 for update;
 if current_version is distinct from p_version then return false; end if;
 if p_initialize then
   if ready or exists(select 1 from public.campus_records_v1) then return false; end if;
 elsif not ready then return false;
 end if;
 if jsonb_typeof(p_changes) <> 'array' or jsonb_typeof(p_cache) <> 'array' or jsonb_typeof(p_properties) <> 'object' then
   raise exception 'Invalid write packet';
 end if;
 for item in select value from jsonb_array_elements(p_changes) loop
   if item->'value' = 'null'::jsonb then
     delete from public.campus_records_v1 where collection=item->>'collection' and id=item->>'id';
   else
     insert into public.campus_records_v1(collection,id,value) values(item->>'collection',item->>'id',item->'value')
     on conflict(collection,id) do update set value=excluded.value;
   end if;
 end loop;
 if p_initialize and not exists(select 1 from public.campus_records_v1 where collection='users' and value->>'role'='Admin' and value->>'active'='true' and coalesce(value->>'removed','false')='false') then
   raise exception 'Import requires an active administrator';
 end if;
 delete from public.campus_cache_v1 where expires<=(extract(epoch from statement_timestamp())*1000)::bigint;
 for item in select value from jsonb_array_elements(p_cache) loop
   insert into public.campus_cache_v1(key,value,expires) values(item->>'key',item->>'value',(item->>'expires')::bigint)
   on conflict(key) do update set value=excluded.value,expires=excluded.expires;
 end loop;
 update public.campus_meta_v1 set version=version+1,initialized=ready or p_initialize,properties=p_properties-'SKOOL_SECRET' where id=1;
 return true;
end;$$;

revoke all on function public.campus_snapshot_v1() from public,anon,authenticated;
revoke all on function public.campus_commit_v1(bigint,jsonb,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.campus_snapshot_v1() to service_role;
grant execute on function public.campus_commit_v1(bigint,jsonb,jsonb,jsonb,boolean) to service_role;
notify pgrst, 'reload schema';
commit;
