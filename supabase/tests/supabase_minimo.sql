/* ============================================================================
 * Simulación MÍNIMA de Supabase para probar la migración en un Postgres suelto
 * ----------------------------------------------------------------------------
 * NO es Supabase: solo lo que la migración del portal necesita para existir y
 * para que las pruebas de RLS se comporten igual:
 *   - roles anon / authenticated / service_role (este último con BYPASSRLS),
 *   - permisos por defecto como los de Supabase (todo a los tres roles; la
 *     migración los recorta),
 *   - esquema auth con users, uid(), jwt() y role() leyendo request.jwt.claims
 *     (así PostgREST le pasa la identidad a Postgres),
 *   - esquema storage con buckets, objects y foldername().
 * ==========================================================================*/

create role anon nologin noinherit;
create role authenticated nologin noinherit;
create role service_role nologin noinherit bypassrls;

grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

/* ------------------------------------------------------------------ auth */
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

create table auth.users (
  id    uuid primary key default gen_random_uuid(),
  email text
);
-- Como en Supabase: authenticated NO puede leer auth.users.

create function auth.jwt() returns jsonb
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;

create function auth.uid() returns uuid
language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid
$$;

create function auth.role() returns text
language sql stable as $$
  select nullif(auth.jwt() ->> 'role', '')
$$;

grant execute on function auth.jwt(), auth.uid(), auth.role() to anon, authenticated, service_role;

/* --------------------------------------------------------------- storage */
create schema storage;
grant usage on schema storage to anon, authenticated, service_role;

create table storage.buckets (
  id                 text primary key,
  name               text not null unique,
  public             boolean default false,
  file_size_limit    bigint,
  allowed_mime_types text[],
  created_at         timestamptz default now()
);

create table storage.objects (
  id         uuid primary key default gen_random_uuid(),
  bucket_id  text references storage.buckets (id),
  name       text,
  owner      uuid,
  metadata   jsonb,
  created_at timestamptz default now(),
  constraint objects_ruta_unica unique (bucket_id, name)
);
alter table storage.objects enable row level security;

grant all on storage.buckets, storage.objects to anon, authenticated, service_role;

create function storage.foldername(name text) returns text[]
language plpgsql immutable as $$
declare partes text[];
begin
  select string_to_array(name, '/') into partes;
  return partes[1:array_length(partes, 1) - 1];
end
$$;
