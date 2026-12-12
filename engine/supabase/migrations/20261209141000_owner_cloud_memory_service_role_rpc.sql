-- Route the owner Edge Function through public-schema RPC wrappers.
-- The memory schema and its tables remain private and unexposed.
-- All wrappers are SECURITY INVOKER and executable only by service_role.

create or replace function public.owner_cloud_memory_is_owner(p_email text)
returns boolean
language sql
stable
security invoker
set search_path = pg_catalog, public, memory
as $$
  select exists (
    select 1
    from memory.owner_allowlist as oa
    where oa.email = lower(btrim(p_email))
      and oa.enabled is true
  );
$$;

create or replace function public.owner_cloud_memory_list(p_namespace text default null)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public, memory
as $$
  select coalesce(
    jsonb_agg(to_jsonb(r) order by r.updated_at desc),
    '[]'::jsonb
  )
  from (
    select
      id, namespace, record_key, summary, classification, status,
      version, created_at, updated_at
    from memory.records
    where p_namespace is null or namespace = p_namespace
    order by updated_at desc
    limit 200
  ) as r;
$$;

create or replace function public.owner_cloud_memory_get(
  p_namespace text,
  p_record_key text
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = pg_catalog, public, memory
as $$
declare
  v_record jsonb;
  v_versions jsonb;
begin
  select to_jsonb(r)
    into v_record
  from memory.records as r
  where r.namespace = p_namespace
    and r.record_key = p_record_key
  limit 1;

  if v_record is null then
    return null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'version', rv.version,
        'summary', rv.summary,
        'content', rv.content,
        'change_reason', rv.change_reason,
        'created_at', rv.created_at
      )
      order by rv.version asc
    ),
    '[]'::jsonb
  )
    into v_versions
  from memory.record_versions as rv
  where rv.record_id = (v_record ->> 'id')::uuid;

  return jsonb_build_object('record', v_record, 'versions', v_versions);
end;
$$;

create or replace function public.owner_cloud_memory_upsert(
  p_namespace text,
  p_record_key text,
  p_summary text,
  p_content jsonb,
  p_classification text,
  p_provenance text,
  p_change_reason text,
  p_actor text
)
returns jsonb
language sql
volatile
security invoker
set search_path = pg_catalog, public, memory
as $$
  select to_jsonb(
    memory.owner_upsert_record(
      p_namespace, p_record_key, p_summary, p_content,
      p_classification, p_provenance, p_change_reason, p_actor
    )
  );
$$;

create or replace function public.owner_cloud_memory_archive(
  p_namespace text,
  p_record_key text,
  p_actor text
)
returns jsonb
language sql
volatile
security invoker
set search_path = pg_catalog, public, memory
as $$
  select to_jsonb(
    memory.owner_archive_record(p_namespace, p_record_key, p_actor)
  );
$$;

create or replace function public.owner_cloud_memory_audit()
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, public, memory
as $$
  select coalesce(
    jsonb_agg(to_jsonb(a) order by a.created_at desc),
    '[]'::jsonb
  )
  from (
    select id, event_type, record_id, actor, details, created_at
    from memory.audit_events
    order by created_at desc
    limit 100
  ) as a;
$$;

revoke all on function public.owner_cloud_memory_is_owner(text) from public, anon, authenticated;
revoke all on function public.owner_cloud_memory_list(text) from public, anon, authenticated;
revoke all on function public.owner_cloud_memory_get(text, text) from public, anon, authenticated;
revoke all on function public.owner_cloud_memory_upsert(text, text, text, jsonb, text, text, text, text) from public, anon, authenticated;
revoke all on function public.owner_cloud_memory_archive(text, text, text) from public, anon, authenticated;
revoke all on function public.owner_cloud_memory_audit() from public, anon, authenticated;

grant execute on function public.owner_cloud_memory_is_owner(text) to service_role;
grant execute on function public.owner_cloud_memory_list(text) to service_role;
grant execute on function public.owner_cloud_memory_get(text, text) to service_role;
grant execute on function public.owner_cloud_memory_upsert(text, text, text, jsonb, text, text, text, text) to service_role;
grant execute on function public.owner_cloud_memory_archive(text, text, text) to service_role;
grant execute on function public.owner_cloud_memory_audit() to service_role;

do $$
declare
  v_signature text;
begin
  foreach v_signature in array array[
    'public.owner_cloud_memory_is_owner(text)',
    'public.owner_cloud_memory_list(text)',
    'public.owner_cloud_memory_get(text,text)',
    'public.owner_cloud_memory_upsert(text,text,text,jsonb,text,text,text,text)',
    'public.owner_cloud_memory_archive(text,text,text)',
    'public.owner_cloud_memory_audit()'
  ]
  loop
    if has_function_privilege('anon', v_signature, 'EXECUTE')
       or has_function_privilege('authenticated', v_signature, 'EXECUTE') then
      raise exception 'Cloud Memory RPC must not be executable by anon or authenticated: %', v_signature;
    end if;
    if not has_function_privilege('service_role', v_signature, 'EXECUTE') then
      raise exception 'service_role must be able to execute Cloud Memory RPC: %', v_signature;
    end if;
  end loop;
end;
$$;

notify pgrst, 'reload schema';
