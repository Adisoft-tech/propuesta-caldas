/* ============================================================================
 * PORTAL DEL PRESTADOR (TER-36) — tablas, seguridad por fila y almacenamiento
 * ----------------------------------------------------------------------------
 * Para Supabase (Postgres + Auth + Storage). Es idempotente: se puede volver a
 * aplicar sin romper nada.
 *
 * Idea de seguridad (defensa en capas, de la más fuerte a la más débil):
 *   1. RLS ACTIVADO Y FORZADO en todas las tablas: cada usuario ve y escribe solo
 *      lo suyo, identificado con auth.uid(). `anon` no tiene permiso sobre nada.
 *   2. GRANT mínimos: se revoca todo y se da solo lo que cada rol necesita.
 *   3. Triggers que fijan lo que el usuario no debe decidir (versión del
 *      documento, fecha de subida, vínculo con un comercio, expediente).
 *
 * Reglas del producto que la base de datos hace cumplir:
 *   - Subir evidencia NO da sello: el prestador solo inserta documentos
 *     'en-revision'; no puede aceptarlos, rechazarlos ni editarlos ni borrarlos.
 *   - Los documentos nunca se borran: reemplazar = versión siguiente del mismo tipo.
 *   - Reclamar un comercio lo deja 'por-confirmar' (solo un revisor lo confirma),
 *     y un comercio solo puede ser reclamado por UN prestador.
 *   - Sin consentimiento aceptado no se puede crear la ficha ni subir nada.
 *   - El consentimiento es un registro que no se edita ni se borra.
 *
 * Supuesto de despliegue: las funciones SECURITY DEFINER las ejecuta su dueño
 * (`postgres` en Supabase), que tiene BYPASSRLS. Es lo normal en Supabase.
 *
 * Los ids de los 17 tipos de documento, los 4 módulos y los 16 criterios están
 * repetidos aquí en CHECK; la fuente de verdad es lib/sellos.ts. Si cambian
 * allá, hay que crear una migración nueva que actualice estos CHECK.
 * ==========================================================================*/

/* ---------------------------------------------------------------------------
 * 0. Funciones de apoyo
 * ------------------------------------------------------------------------- */

-- Fecha de hoy en Colombia (lib/sellos.ts: hoyISO). Estable, no inmutable: depende del reloj.
create or replace function public.hoy_bogota() returns date
language sql stable
set search_path = pg_catalog
as $$ select (now() at time zone 'America/Bogota')::date $$;

/* ---------------------------------------------------------------------------
 * 1. Tablas
 * ------------------------------------------------------------------------- */

-- Un prestador por usuario autenticado (auth.users).
create table if not exists public.prestador (
  id             uuid primary key default gen_random_uuid(),
  usuario_id     uuid not null unique references auth.users (id) on delete cascade,
  nombre         text not null check (char_length(nombre) between 2 and 120),
  tipo           text not null check (char_length(tipo) between 2 and 60),
  -- slug de lib/territorio.ts (p. ej. 'chinchina')
  municipio      text not null check (municipio ~ '^[a-z-]{2,40}$'),
  contacto       text check (contacto is null or char_length(contacto) between 7 and 40),
  -- RNT que el propio prestador escribe; NO está verificado.
  rnt            text check (rnt is null or char_length(rnt) between 3 and 30),
  -- Clave del comercio del directorio (lib/prestador/tipos.ts: claveComercio).
  comercio_clave text check (comercio_clave is null or (char_length(comercio_clave) <= 170 and comercio_clave ~ '^[a-z0-9-]+/[a-z0-9-]+$')),
  -- Lo calcula el trigger prestador_antes; el prestador no lo decide.
  vinculo        text not null default 'sin-vincular' check (vinculo in ('sin-vincular', 'por-confirmar', 'confirmado')),
  creado_en      timestamptz not null default now(),
  constraint prestador_vinculo_coherente check ((comercio_clave is null) = (vinculo = 'sin-vincular'))
);

-- Un expediente por prestador (se crea solo con la ficha).
create table if not exists public.expediente (
  id          uuid primary key default gen_random_uuid(),
  prestador_id uuid not null unique references public.prestador (id) on delete cascade,
  -- Módulos a los que se postula (ids de lib/sellos.ts).
  modulos     text[] not null default '{}'
              check (modulos <@ array['origen', 'sostenibilidad', 'seguridad', 'accesibilidad']::text[]),
  creado_en   timestamptz not null default now()
);

-- Documentos de evidencia, versionados. NUNCA se actualizan ni se borran desde la app.
create table if not exists public.documento (
  id              uuid primary key default gen_random_uuid(),
  expediente_id   uuid not null references public.expediente (id) on delete cascade,
  tipo            text not null check (tipo in (
                    'rnt', 'camara', 'geo', 'proveedores', 'trazabilidad', 'residuos', 'agua-energia',
                    'laboral', 'ambiental', 'emergencia', 'estructural', 'primeros-auxilios', 'poliza',
                    'acceso', 'banos', 'ruta-pausada', 'salud')),
  -- 1, 2, 3… por (expediente, tipo). Lo asigna el trigger documento_antes_insert.
  version         int  not null default 1 check (version >= 1),
  archivo_nombre  text not null check (char_length(archivo_nombre) between 1 and 120),
  archivo_mime    text not null check (archivo_mime in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  archivo_bytes   int  not null check (archivo_bytes between 1 and 4194304),
  archivo_sha256  text not null check (archivo_sha256 ~ '^[0-9a-f]{64}$'),
  -- Ruta en el bucket 'evidencia': <prestador_id>/<id del documento>.
  archivo_ruta    text not null check (char_length(archivo_ruta) <= 100),
  emitido         date not null,
  vence           date,
  referencia      text check (referencia is null or char_length(referencia) <= 80),
  estado          text not null default 'en-revision' check (estado in ('en-revision', 'aceptado', 'rechazado', 'reemplazado')),
  motivo_rechazo  text check (motivo_rechazo is null or char_length(motivo_rechazo) <= 500),
  subido_en       timestamptz not null default now(),
  revisado_en     timestamptz,
  constraint documento_version_unica unique (expediente_id, tipo, version),
  constraint documento_vence_posterior check (vence is null or vence > emitido),
  constraint documento_vence_max_10_anios check (vence is null or vence <= emitido + interval '10 years'),
  constraint documento_rechazo_con_motivo check (estado <> 'rechazado' or motivo_rechazo is not null)
);

-- Declaraciones (nivel 1): "declaro cumplir este criterio". Es una afirmación, no una verificación.
create table if not exists public.declaracion (
  id            uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expediente (id) on delete cascade,
  criterio_id   text not null check (criterio_id in (
                  'or-legal', 'or-ubic', 'or-prov', 'or-traz',
                  'so-resid', 'so-agua', 'so-soc', 'so-bio',
                  'se-emerg', 'se-estr', 'se-pa', 'se-seg',
                  'ac-acc', 'ac-bano', 'ac-ruta', 'ac-salud')),
  fecha         date not null default public.hoy_bogota(),
  constraint declaracion_unica unique (expediente_id, criterio_id)
);

-- Auditorías de campo: SOLO las registra un auditor (otra tarea). El prestador únicamente las lee.
create table if not exists public.auditoria (
  id            uuid primary key default gen_random_uuid(),
  expediente_id uuid not null references public.expediente (id) on delete cascade,
  modulo        text not null check (modulo in ('origen', 'sostenibilidad', 'seguridad', 'accesibilidad')),
  fecha         date not null,
  vence         date,
  auditor       text not null check (char_length(auditor) between 1 and 120)
);

-- Aceptaciones del tratamiento de datos: quién, cuándo y qué versión del texto. No se editan.
create table if not exists public.consentimiento (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references auth.users (id) on delete cascade,
  version     text not null check (char_length(version) between 1 and 60),
  aceptado_en timestamptz not null default now(),
  constraint consentimiento_unico unique (usuario_id, version)
);

-- Quién reclamó cada comercio del directorio. Un comercio, un prestador.
-- La tabla la llena un trigger (prestador_reclamo); la app no la escribe directamente.
create table if not exists public.comercio_reclamo (
  id             uuid primary key default gen_random_uuid(),
  comercio_clave text not null unique,
  prestador_id   uuid not null unique references public.prestador (id) on delete cascade,
  reclamado_en   timestamptz not null default now()
);

-- Índices (las UNIQUE ya crean los suyos: usuario_id, prestador_id, versión, criterio, clave).
create index if not exists documento_cola_revision_idx on public.documento (subido_en) where estado = 'en-revision';
create index if not exists consentimiento_usuario_idx on public.consentimiento (usuario_id);
create index if not exists auditoria_expediente_idx on public.auditoria (expediente_id);

/* ---------------------------------------------------------------------------
 * 2. Funciones de identidad (SECURITY DEFINER, search_path fijado)
 *    Evitan subconsultas anidadas dentro de las políticas.
 * ------------------------------------------------------------------------- */

create or replace function public.mi_prestador_id() returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$ select p.id from public.prestador p where p.usuario_id = (select auth.uid()) $$;

create or replace function public.mi_expediente_id() returns uuid
language sql stable security definer
set search_path = public, pg_temp
as $$
  select e.id from public.expediente e join public.prestador p on p.id = e.prestador_id
  where p.usuario_id = (select auth.uid())
$$;

create or replace function public.tengo_consentimiento() returns boolean
language sql stable security definer
set search_path = public, pg_temp
as $$ select exists (select 1 from public.consentimiento c where c.usuario_id = (select auth.uid())) $$;

-- ¿Quien llama es un revisor? (RESERVA para TER-38). Solo cuenta app_metadata, que
-- únicamente se puede cambiar con la service role; user_metadata lo edita el propio usuario
-- y por eso NO se usa jamás.
create or replace function public.es_revisor() returns boolean
language sql stable
set search_path = pg_catalog, public
as $$ select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'rol', '') = 'revisor' $$;

-- Claves de comercios ya reclamados, SIN revelar quién (la tabla solo la ve su dueño).
create or replace function public.comercios_reclamados() returns setof text
language sql stable security definer
set search_path = public, pg_temp
as $$ select r.comercio_clave from public.comercio_reclamo r $$;

/* ---------------------------------------------------------------------------
 * 3. Triggers
 * ------------------------------------------------------------------------- */

-- 3.1 Ficha: el vínculo con el comercio lo decide la base, no el prestador.
--     (Mismo cálculo que calcularVinculo en lib/prestador/validar.ts.)
--     "Privilegiado" = service_role / postgres (un revisor futuro): no se le recalcula.
create or replace function public.prestador_antes() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  privilegiado boolean := current_user not in ('anon', 'authenticated');
begin
  if privilegiado then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.vinculo := case when new.comercio_clave is null then 'sin-vincular' else 'por-confirmar' end;
    new.creado_en := now();
    return new;
  end if;

  -- UPDATE
  if new.id <> old.id or new.usuario_id <> old.usuario_id or new.creado_en <> old.creado_en then
    raise exception 'campo_inmutable' using errcode = '42501';
  end if;

  if old.vinculo = 'confirmado' then
    -- Adisoft ya confirmó este comercio: el prestador no puede soltarlo ni cambiarlo.
    if new.comercio_clave is distinct from old.comercio_clave then
      raise exception 'ficha_confirmada' using errcode = '42501';
    end if;
    -- Si cambia el nombre o el municipio, ya no es lo que se confirmó: vuelve a revisión.
    new.vinculo := case when new.nombre = old.nombre and new.municipio = old.municipio then 'confirmado' else 'por-confirmar' end;
  elsif new.comercio_clave is null then
    new.vinculo := 'sin-vincular';
  elsif new.comercio_clave is not distinct from old.comercio_clave then
    new.vinculo := old.vinculo;
  else
    new.vinculo := 'por-confirmar';
  end if;
  return new;
end;
$$;

drop trigger if exists prestador_antes on public.prestador;
create trigger prestador_antes before insert or update on public.prestador
  for each row execute function public.prestador_antes();

-- 3.2 Ficha: crea el expediente vacío y sincroniza el reclamo del comercio (atómico con la ficha).
--     SECURITY DEFINER porque el prestador no puede escribir en comercio_reclamo ni en expediente.
create or replace function public.prestador_despues() returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.expediente (prestador_id) values (new.id);
  end if;

  if tg_op = 'INSERT' or old.comercio_clave is distinct from new.comercio_clave then
    if tg_op = 'UPDATE' then
      delete from public.comercio_reclamo where prestador_id = new.id; -- suelta el anterior
    end if;
    if new.comercio_clave is not null then
      begin
        insert into public.comercio_reclamo (comercio_clave, prestador_id) values (new.comercio_clave, new.id);
      exception when unique_violation then
        -- Otro prestador ya lo reclamó. Se deshace toda la operación.
        raise exception 'comercio_ya_reclamado' using errcode = '23505';
      end;
    end if;
  end if;
  return null;
end;
$$;

drop trigger if exists prestador_despues on public.prestador;
create trigger prestador_despues after insert or update of comercio_clave on public.prestador
  for each row execute function public.prestador_despues();

-- 3.3 Consentimiento: la fecha la pone el servidor (no se puede retrodatar).
create or replace function public.consentimiento_antes() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.aceptado_en := now();
  return new;
end;
$$;

drop trigger if exists consentimiento_antes on public.consentimiento;
create trigger consentimiento_antes before insert on public.consentimiento
  for each row execute function public.consentimiento_antes();

-- 3.4 Declaración: la fecha la pone el servidor.
create or replace function public.declaracion_antes() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.fecha := public.hoy_bogota();
  return new;
end;
$$;

drop trigger if exists declaracion_antes on public.declaracion;
create trigger declaracion_antes before insert on public.declaracion
  for each row execute function public.declaracion_antes();

-- 3.5 Documento: asigna la versión, marca la anterior como 'reemplazado' (salvo que esté
--     'rechazado': esa queda como historial con su motivo) y valida lo que RLS no puede.
--     SECURITY DEFINER: el prestador no tiene permiso de UPDATE sobre documento.
create or replace function public.documento_antes_insert() returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  -- Este trigger corre ANTES de la política RLS y con permisos de dueño: lo primero es
  -- comprobar que el expediente es del usuario, para que nadie pueda tocar ni bloquear
  -- (ni siquiera de paso) las filas de otro. Un revisor / la service role no pasa por aquí.
  if current_user in ('anon', 'authenticated') and new.expediente_id is distinct from public.mi_expediente_id() then
    raise exception 'expediente_ajeno' using errcode = '42501';
  end if;

  -- Serializa las subidas del mismo expediente: dos a la vez no pelean por la misma versión.
  perform 1 from public.expediente e where e.id = new.expediente_id for update;

  if new.emitido > public.hoy_bogota() then
    raise exception 'emision_futura' using errcode = '23514';
  end if;

  -- El archivo debe existir de verdad en el bucket privado antes de referenciarlo.
  if not exists (
    select 1 from storage.objects o where o.bucket_id = 'evidencia' and o.name = new.archivo_ruta
  ) then
    raise exception 'archivo_no_subido' using errcode = '23503';
  end if;

  select coalesce(max(d.version), 0) + 1 into new.version
  from public.documento d where d.expediente_id = new.expediente_id and d.tipo = new.tipo;

  update public.documento d set estado = 'reemplazado'
  where d.expediente_id = new.expediente_id and d.tipo = new.tipo and d.estado in ('aceptado', 'en-revision');

  new.subido_en := now();
  return new;
end;
$$;

drop trigger if exists documento_antes_insert on public.documento;
create trigger documento_antes_insert before insert on public.documento
  for each row execute function public.documento_antes_insert();

/* ---------------------------------------------------------------------------
 * 4. Permisos (GRANT) — todo cerrado, y se abre solo lo necesario
 * ------------------------------------------------------------------------- */

revoke all on table public.prestador, public.expediente, public.documento, public.declaracion,
  public.auditoria, public.consentimiento, public.comercio_reclamo from public, anon, authenticated;

grant select on public.prestador, public.expediente, public.documento, public.declaracion,
  public.auditoria, public.consentimiento, public.comercio_reclamo to authenticated;

-- Ficha: crear y editar SOLO los campos del formulario (no id, usuario_id, vínculo ni fechas).
grant insert (usuario_id, nombre, tipo, municipio, contacto, rnt, comercio_clave) on public.prestador to authenticated;
grant update (nombre, tipo, municipio, contacto, rnt, comercio_clave) on public.prestador to authenticated;
-- Expediente: solo los módulos elegidos.
grant update (modulos) on public.expediente to authenticated;
-- Documento: solo insertar (nunca update ni delete).
grant insert on public.documento to authenticated;
-- Declaración: insertar y borrar (marcar y desmarcar).
grant insert, delete on public.declaracion to authenticated;
-- Consentimiento: solo insertar (no se edita ni se borra).
grant insert on public.consentimiento to authenticated;
-- Auditoría y reclamos: solo lectura (select, arriba).

-- Funciones: ni anon ni el público las ejecutan; solo usuarios con sesión.
revoke all on function public.mi_prestador_id(), public.mi_expediente_id(), public.tengo_consentimiento(),
  public.es_revisor(), public.comercios_reclamados(), public.hoy_bogota() from public, anon;
grant execute on function public.mi_prestador_id(), public.mi_expediente_id(), public.tengo_consentimiento(),
  public.es_revisor(), public.comercios_reclamados(), public.hoy_bogota() to authenticated, service_role;
revoke all on function public.prestador_antes(), public.prestador_despues(),
  public.consentimiento_antes(), public.declaracion_antes(), public.documento_antes_insert() from public, anon, authenticated;

/* ---------------------------------------------------------------------------
 * 5. RLS activado y FORZADO + políticas
 * ------------------------------------------------------------------------- */

alter table public.prestador        enable row level security;  alter table public.prestador        force row level security;
alter table public.expediente       enable row level security;  alter table public.expediente       force row level security;
alter table public.documento        enable row level security;  alter table public.documento        force row level security;
alter table public.declaracion      enable row level security;  alter table public.declaracion      force row level security;
alter table public.auditoria        enable row level security;  alter table public.auditoria        force row level security;
alter table public.consentimiento   enable row level security;  alter table public.consentimiento   force row level security;
alter table public.comercio_reclamo enable row level security;  alter table public.comercio_reclamo force row level security;

-- ---- prestador: cada usuario, su ficha -------------------------------------
drop policy if exists prestador_select on public.prestador;
create policy prestador_select on public.prestador for select to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists prestador_insert on public.prestador;
create policy prestador_insert on public.prestador for insert to authenticated
  with check (usuario_id = (select auth.uid()) and (select public.tengo_consentimiento()));

drop policy if exists prestador_update on public.prestador;
create policy prestador_update on public.prestador for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));
-- Sin política DELETE: la ficha no se borra desde la app.

-- ---- expediente ---------------------------------------------------------------
drop policy if exists expediente_select on public.expediente;
create policy expediente_select on public.expediente for select to authenticated
  using (prestador_id = (select public.mi_prestador_id()));

drop policy if exists expediente_update on public.expediente;
create policy expediente_update on public.expediente for update to authenticated
  using (prestador_id = (select public.mi_prestador_id()))
  with check (prestador_id = (select public.mi_prestador_id()));
-- Sin INSERT (lo crea el trigger) ni DELETE.

-- ---- documento: solo ver y subir; subir = siempre 'en-revision' -----------------
drop policy if exists documento_select on public.documento;
create policy documento_select on public.documento for select to authenticated
  using (expediente_id = (select public.mi_expediente_id()));

drop policy if exists documento_insert on public.documento;
create policy documento_insert on public.documento for insert to authenticated
  with check (
    expediente_id = (select public.mi_expediente_id())
    and (select public.tengo_consentimiento())
    and estado = 'en-revision'
    and motivo_rechazo is null
    and revisado_en is null
    -- el archivo está bajo SU carpeta del bucket y se llama como el documento
    and archivo_ruta = (select public.mi_prestador_id())::text || '/' || id::text
  );
-- Sin UPDATE ni DELETE: aceptar/rechazar es de un revisor (TER-38); el historial no se borra.

-- ---- declaración: la puede crear y borrar su dueño ------------------------------
drop policy if exists declaracion_select on public.declaracion;
create policy declaracion_select on public.declaracion for select to authenticated
  using (expediente_id = (select public.mi_expediente_id()));

drop policy if exists declaracion_insert on public.declaracion;
create policy declaracion_insert on public.declaracion for insert to authenticated
  with check (expediente_id = (select public.mi_expediente_id()));

drop policy if exists declaracion_delete on public.declaracion;
create policy declaracion_delete on public.declaracion for delete to authenticated
  using (expediente_id = (select public.mi_expediente_id()));

-- ---- auditoría: el prestador solo lee las suyas ---------------------------------
drop policy if exists auditoria_select on public.auditoria;
create policy auditoria_select on public.auditoria for select to authenticated
  using (expediente_id = (select public.mi_expediente_id()));

-- ---- consentimiento: ver e insertar el propio; nunca editar ni borrar -----------
drop policy if exists consentimiento_select on public.consentimiento;
create policy consentimiento_select on public.consentimiento for select to authenticated
  using (usuario_id = (select auth.uid()));

drop policy if exists consentimiento_insert on public.consentimiento;
create policy consentimiento_insert on public.consentimiento for insert to authenticated
  with check (usuario_id = (select auth.uid()));

-- ---- reclamos: cada prestador ve solo el suyo (los demás, vía comercios_reclamados()) ----
drop policy if exists reclamo_select on public.comercio_reclamo;
create policy reclamo_select on public.comercio_reclamo for select to authenticated
  using (prestador_id = (select public.mi_prestador_id()));

/* ---- RESERVA PARA UN REVISOR (futuro, TER-38) -------------------------------------
 * Un usuario con app_metadata.rol = 'revisor' (asignado con la service role; el
 * usuario NO puede cambiarlo) puede LEER lo necesario para revisar. Escribir
 * (aceptar/rechazar documentos, confirmar vínculos, registrar auditorías) se hará
 * en TER-38, con funciones propias; mientras tanto solo lo hace la service role.
 * ------------------------------------------------------------------------------- */
drop policy if exists prestador_revisor_select on public.prestador;
create policy prestador_revisor_select on public.prestador for select to authenticated
  using ((select public.es_revisor()));

drop policy if exists expediente_revisor_select on public.expediente;
create policy expediente_revisor_select on public.expediente for select to authenticated
  using ((select public.es_revisor()));

drop policy if exists documento_revisor_select on public.documento;
create policy documento_revisor_select on public.documento for select to authenticated
  using ((select public.es_revisor()));

drop policy if exists declaracion_revisor_select on public.declaracion;
create policy declaracion_revisor_select on public.declaracion for select to authenticated
  using ((select public.es_revisor()));

drop policy if exists auditoria_revisor_select on public.auditoria;
create policy auditoria_revisor_select on public.auditoria for select to authenticated
  using ((select public.es_revisor()));

drop policy if exists reclamo_revisor_select on public.comercio_reclamo;
create policy reclamo_revisor_select on public.comercio_reclamo for select to authenticated
  using ((select public.es_revisor()));

/* ---------------------------------------------------------------------------
 * 6. Storage: bucket privado 'evidencia', con carpeta por prestador
 *    Ruta de cada archivo: <prestador_id>/<id del documento>
 * ------------------------------------------------------------------------- */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidencia', 'evidencia', false, 4194304, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Ver: solo los archivos bajo su propia carpeta.
drop policy if exists evidencia_select on storage.objects;
create policy evidencia_select on storage.objects for select to authenticated
  using (bucket_id = 'evidencia' and (storage.foldername(name))[1] = (select public.mi_prestador_id())::text);

-- Subir: solo bajo su propia carpeta. Sin UPDATE ni DELETE: la evidencia no se sobrescribe ni se borra.
drop policy if exists evidencia_insert on storage.objects;
create policy evidencia_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'evidencia'
    and (storage.foldername(name))[1] = (select public.mi_prestador_id())::text
    and (select public.tengo_consentimiento())
  );

-- RESERVA (TER-38): un revisor puede leer la evidencia para revisarla.
drop policy if exists evidencia_revisor_select on storage.objects;
create policy evidencia_revisor_select on storage.objects for select to authenticated
  using (bucket_id = 'evidencia' and (select public.es_revisor()));
