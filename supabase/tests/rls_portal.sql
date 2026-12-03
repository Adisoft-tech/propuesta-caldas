/* ============================================================================
 * Pruebas de seguridad (RLS) del portal del prestador — TER-36
 * ----------------------------------------------------------------------------
 * Las corre supabase/tests/run_local.sh sobre un Postgres temporal con la
 * migración ya aplicada. Cada prueba se ejecuta como un rol y un usuario
 * distintos (SET ROLE + request.jwt.claims, que es como Supabase le pasa la
 * identidad a Postgres), no como el dueño de la base.
 *
 * Personajes:
 *   A, B   prestadores (cada uno con su ficha, expediente y documentos)
 *   C      usuario sin consentimiento ni ficha
 *   R      revisor (app_metadata.rol = 'revisor'), una reserva de TER-38
 *   anon   sin sesión;  "sin uid" = rol authenticated con un JWT sin sub
 *
 * Al final imprime "N pruebas, M fallos" y sale con error si hay algún fallo.
 * ==========================================================================*/

\set ON_ERROR_STOP on
\set QUIET on
\pset pager off
\pset format unaligned
\pset tuples_only on

\o /dev/null
create schema t;
create table t.res (n serial primary key, nombre text not null, ok boolean not null, detalle text);

/* ------------------------------------------------------------- ayudantes */

-- Se hace pasar por (rol, usuario, claims) hasta el próximo `reset role`.
create function t.como(uid uuid, rol text, claims jsonb) returns void
language plpgsql as $$
begin
  perform set_config(
    'request.jwt.claims',
    coalesce(claims, case when uid is null then '{}'::jsonb else jsonb_build_object('sub', uid, 'role', rol) end)::text,
    true);
  execute format('set local role %I', rol);
end $$;

-- Ejecuta `q` como ese usuario. Devuelve si salió bien, el SQLSTATE y el mensaje si falló,
-- y cuántas filas tocó. Siempre vuelve al rol original.
create function t.ejecutar(q text, uid uuid default null, rol text default 'authenticated', claims jsonb default null,
  out exito boolean, out estado text, out mensaje text, out filas bigint)
language plpgsql as $$
begin
  perform t.como(uid, rol, claims);
  begin
    execute q;
    get diagnostics filas = row_count;
    exito := true;
  exception when others then
    get stacked diagnostics estado = returned_sqlstate, mensaje = message_text;
    exito := false;
    filas := 0;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Igual, pero para una consulta que devuelve UN valor: lo entrega como texto ('ERROR:<sqlstate>' si falla).
create function t.valor(q text, uid uuid default null, rol text default 'authenticated', claims jsonb default null)
returns text language plpgsql as $$
declare v text;
begin
  perform t.como(uid, rol, claims);
  begin
    execute q into v;
  exception when others then
    v := 'ERROR:' || sqlstate;
  end;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  return v;
end $$;

create function t.afirma(nombre text, cond boolean, detalle text default null) returns void
language sql as $$ insert into t.res (nombre, ok, detalle) values (nombre, coalesce(cond, false), detalle) $$;

-- Debe tener éxito.
create function t.exito(nombre text, q text, uid uuid default null, rol text default 'authenticated', claims jsonb default null)
returns void language plpgsql as $$
declare r record;
begin
  select * into r from t.ejecutar(q, uid, rol, claims);
  perform t.afirma(nombre, r.exito, case when r.exito then null else r.estado || ' ' || r.mensaje end);
end $$;

-- Debe fallar con uno de esos SQLSTATE (42501 = sin permiso o RLS; 23xxx = restricción; P0001 = nuestro).
-- Exigir el código evita que un error de sintaxis en la prueba cuente como "bloqueado".
create function t.falla(nombre text, q text, uid uuid default null, estados text[] default array['42501'],
  rol text default 'authenticated', claims jsonb default null)
returns void language plpgsql as $$
declare r record;
begin
  select * into r from t.ejecutar(q, uid, rol, claims);
  perform t.afirma(nombre, not r.exito and r.estado = any (estados),
    case when r.exito then 'no falló (tocó ' || r.filas || ' filas)' else 'falló con ' || r.estado || ' ' || r.mensaje end);
end $$;

-- Un UPDATE/DELETE que no debe tener efecto: falla por permisos o no toca ninguna fila.
create function t.sin_efecto(nombre text, q text, uid uuid default null, rol text default 'authenticated', claims jsonb default null)
returns void language plpgsql as $$
declare r record;
begin
  select * into r from t.ejecutar(q, uid, rol, claims);
  perform t.afirma(nombre, (not r.exito and r.estado = '42501') or (r.exito and r.filas = 0),
    case when r.exito then 'tocó ' || r.filas || ' filas' else r.estado || ' ' || r.mensaje end);
end $$;

-- Compara el valor que ve ese usuario con el esperado.
create function t.es(nombre text, q text, esperado text, uid uuid default null, rol text default 'authenticated', claims jsonb default null)
returns void language plpgsql as $$
declare v text := t.valor(q, uid, rol, claims);
begin
  perform t.afirma(nombre, v is not distinct from esperado, 'obtuvo ' || coalesce(v, 'NULL') || ', esperaba ' || coalesce(esperado, 'NULL'));
end $$;

-- Ese usuario no ve ninguna fila de la tabla (o ni siquiera tiene permiso de leerla).
create function t.no_ve(nombre text, tabla text, uid uuid default null, rol text default 'authenticated', claims jsonb default null, filtro text default 'true')
returns void language plpgsql as $$
declare v text := t.valor(format('select count(*) from %s where %s', tabla, filtro), uid, rol, claims);
begin
  perform t.afirma(nombre, v in ('0', 'ERROR:42501'), 'obtuvo ' || coalesce(v, 'NULL'));
end $$;

/* ------------------------------------------------------------ personajes */
\set ua   'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
\set ub   'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
\set uc   'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
\set ur   'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
\set ue   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'

insert into auth.users (id, email) values
  (:'ua', 'a@prueba.invalid'), (:'ub', 'b@prueba.invalid'), (:'uc', 'c@prueba.invalid'),
  (:'ur', 'r@prueba.invalid'), (:'ue', 'e@prueba.invalid');

/* ===== 0. Cómo quedó instalada la migración ============================== */
select t.afirma('RLS activado y forzado en las 7 tablas',
  (select count(*) = 7 and bool_and(relrowsecurity and relforcerowsecurity)
     from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('prestador','expediente','documento','declaracion','auditoria','consentimiento','comercio_reclamo')));

select t.afirma('ninguna política (public ni storage) es para anon ni para PUBLIC',
  (select count(*) = 0 from pg_policies where schemaname in ('public', 'storage') and roles && array['anon', 'public']::name[]));

select t.afirma('documento y consentimiento: sin políticas UPDATE ni DELETE',
  (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename in ('documento','consentimiento')
    and cmd in ('UPDATE','DELETE','ALL')));

select t.afirma('storage: ninguna política de evidencia permite UPDATE ni DELETE',
  (select count(*) = 0 from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and policyname like 'evidencia%' and cmd in ('UPDATE','DELETE','ALL')));

select t.afirma('bucket evidencia existe y es privado',
  (select count(*) = 1 and bool_and(not public) from storage.buckets where id = 'evidencia'));

select t.es('anon no puede ejecutar comercios_reclamados()', 'select count(*) from public.comercios_reclamados()', 'ERROR:42501', null, 'anon');

/* ===== 1. Consentimiento ================================================= */
select t.falla('C (sin consentimiento) no puede crear ficha',
  format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio) values (%L, 'Sin consentimiento', 'Finca', 'manizales')$q$, :'uc'), :'uc');

select t.exito('A acepta el consentimiento', format($q$insert into public.consentimiento (usuario_id, version) values (%L, 'borrador-2026-12')$q$, :'ua'), :'ua');
select t.exito('B acepta el consentimiento', format($q$insert into public.consentimiento (usuario_id, version) values (%L, 'borrador-2026-12')$q$, :'ub'), :'ub');

select t.falla('A no puede registrar un consentimiento a nombre de B',
  format($q$insert into public.consentimiento (usuario_id, version) values (%L, 'otra-version')$q$, :'ub'), :'ua');
select t.es('A ve solo su consentimiento', 'select count(*) from public.consentimiento', '1', :'ua');
select t.es('B ve solo su consentimiento', 'select count(*) from public.consentimiento', '1', :'ub');
select t.no_ve('B no ve el consentimiento de A', 'public.consentimiento', :'ub', 'authenticated', null, format('usuario_id = %L', :'ua'));

select t.sin_efecto('A no puede editar su consentimiento (UPDATE)', $q$update public.consentimiento set version = 'hackeado'$q$, :'ua');
select t.sin_efecto('A no puede borrar su consentimiento (DELETE)', 'delete from public.consentimiento', :'ua');
select t.sin_efecto('A no puede editar el consentimiento de B', format($q$update public.consentimiento set version = 'x' where usuario_id = %L$q$, :'ub'), :'ua');
select t.afirma('el consentimiento de A y B sigue intacto',
  (select count(*) = 2 and bool_and(version = 'borrador-2026-12') from public.consentimiento));

select t.exito('A acepta una versión nueva intentando retrodatarla',
  format($q$insert into public.consentimiento (usuario_id, version, aceptado_en) values (%L, 'v2', '2000-01-01')$q$, :'ua'), :'ua');
select t.afirma('la fecha del consentimiento la fija el servidor (no se puede retrodatar)',
  (select aceptado_en > now() - interval '1 minute' from public.consentimiento where usuario_id = :'ua' and version = 'v2'));

/* ===== 2. Ficha y vínculo con un comercio ================================ */
select t.falla('A no puede crear una ficha a nombre de otro usuario',
  format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio) values (%L, 'Suplantado', 'Finca', 'manizales')$q$, :'uc'), :'ua');
select t.falla('A no puede nacer "confirmado" (la columna vinculo no se escribe)',
  format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio, comercio_clave, vinculo) values (%L, 'Café A', 'Cafetería', 'manizales', 'manizales/cafe-a', 'confirmado')$q$, :'ua'), :'ua');

select t.exito('A crea su ficha reclamando un comercio',
  format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio, comercio_clave) values (%L, 'Café A', 'Cafetería', 'manizales', 'manizales/cafe-a')$q$, :'ua'), :'ua');
select t.exito('B crea su ficha sin comercio',
  format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio) values (%L, 'Finca B', 'Finca', 'chinchina')$q$, :'ub'), :'ub');

select id as pa from public.prestador where usuario_id = :'ua' \gset
select id as pb from public.prestador where usuario_id = :'ub' \gset
select id as ea from public.expediente where prestador_id = :'pa' \gset
select id as eb from public.expediente where prestador_id = :'pb' \gset

select t.es('reclamar deja la ficha de A "por-confirmar"', 'select vinculo from public.prestador', 'por-confirmar', :'ua');
select t.es('una ficha sin comercio queda "sin-vincular"', 'select vinculo from public.prestador', 'sin-vincular', :'ub');
select t.afirma('el expediente de cada prestador se crea solo con la ficha', (select count(*) = 2 from public.expediente where prestador_id in (:'pa', :'pb')));
select t.es('A ve solo su ficha', 'select count(*) from public.prestador', '1', :'ua');
select t.no_ve('A no ve la ficha de B', 'public.prestador', :'ua', 'authenticated', null, format('id = %L', :'pb'));
select t.no_ve('B no ve la ficha de A', 'public.prestador', :'ub', 'authenticated', null, format('id = %L', :'pa'));
select t.es('A ve solo su expediente', 'select count(*) from public.expediente', '1', :'ua');
select t.no_ve('A no ve el expediente de B', 'public.expediente', :'ua', 'authenticated', null, format('id = %L', :'eb'));

select t.sin_efecto('A no puede editar la ficha de B', format($q$update public.prestador set nombre = 'Hackeado' where id = %L$q$, :'pb'), :'ua');
select t.afirma('la ficha de B sigue igual', (select nombre = 'Finca B' from public.prestador where id = :'pb'));
select t.falla('A no puede reasignar su ficha a otro usuario', format($q$update public.prestador set usuario_id = %L$q$, :'ub'), :'ua');
select t.falla('A no puede marcar su ficha como "confirmado"', $q$update public.prestador set vinculo = 'confirmado'$q$, :'ua');
select t.sin_efecto('A no puede borrar su ficha (DELETE)', 'delete from public.prestador', :'ua');
select t.sin_efecto('A no puede borrar la ficha de B', format('delete from public.prestador where id = %L', :'pb'), :'ua');
select t.afirma('las dos fichas siguen ahí', (select count(*) = 2 from public.prestador));
select t.falla('la ficha rechaza un nombre vacío', $q$update public.prestador set nombre = ''$q$, :'ua', array['23514']);
select t.falla('la ficha rechaza una clave de comercio con formato inválido', $q$update public.prestador set comercio_clave = '../x'$q$, :'ua', array['23514']);

-- Un comercio, un solo prestador.
select t.falla('B no puede reclamar el comercio que ya reclamó A',
  $q$update public.prestador set comercio_clave = 'manizales/cafe-a'$q$, :'ub', array['23505']);
select t.afirma('tras el intento, B sigue sin vínculo y el reclamo sigue siendo de A',
  (select p.comercio_clave is null and p.vinculo = 'sin-vincular' from public.prestador p where p.id = :'pb')
  and (select prestador_id = :'pa' from public.comercio_reclamo where comercio_clave = 'manizales/cafe-a'));
select t.exito('E (otro usuario) acepta el consentimiento', format($q$insert into public.consentimiento (usuario_id, version) values (%L, 'borrador-2026-12')$q$, :'ue'), :'ue');
select t.falla('un tercero tampoco puede NACER reclamando el comercio de A (y no queda ficha a medias)',
  format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio, comercio_clave) values (%L, 'Impostor', 'Cafetería', 'manizales', 'manizales/cafe-a')$q$, :'ue'),
  :'ue', array['23505']);
select t.afirma('E no quedó con ficha ni expediente', (select count(*) = 0 from public.prestador where usuario_id = :'ue') and (select count(*) = 2 from public.expediente));

-- comercios_reclamados(): solo claves, sin decir quién.
select t.es('B ve que "manizales/cafe-a" está reclamado (solo la clave)',
  $q$select string_agg(c, ',') from public.comercios_reclamados() c$q$, 'manizales/cafe-a', :'ub');
select t.es('comercios_reclamados() devuelve texto, no filas con prestador', $q$select pg_typeof(public.comercios_reclamados())::text limit 1$q$, 'text', :'ub');
select t.es('A ve solo su propio reclamo en la tabla', 'select count(*) from public.comercio_reclamo', '1', :'ua');
select t.es('B no ve ninguna fila de reclamos (el de A no es suyo)', 'select count(*) from public.comercio_reclamo', '0', :'ub');
select t.falla('A no puede escribir reclamos directamente',
  format($q$insert into public.comercio_reclamo (comercio_clave, prestador_id) values ('manizales/otro', %L)$q$, :'pa'), :'ua');
select t.falla('B no puede inventarse un reclamo a su nombre',
  format($q$insert into public.comercio_reclamo (comercio_clave, prestador_id) values ('chinchina/x', %L)$q$, :'pb'), :'ub');
select t.sin_efecto('A no puede borrar el reclamo de B ni el suyo directamente', 'delete from public.comercio_reclamo', :'ua');
select t.afirma('el reclamo de A sigue vigente', (select count(*) = 1 from public.comercio_reclamo where prestador_id = :'pa'));

-- Cambiar de comercio suelta el anterior.
select t.exito('A cambia a otro comercio mientras está "por-confirmar"',
  $q$update public.prestador set comercio_clave = 'manizales/cafe-a2'$q$, :'ua');
select t.es('B ya ve libre "manizales/cafe-a" y ocupado "manizales/cafe-a2"',
  $q$select string_agg(c, ',' order by c) from public.comercios_reclamados() c$q$, 'manizales/cafe-a2', :'ub');
select t.exito('ahora B sí puede reclamar "manizales/cafe-a"', $q$update public.prestador set comercio_clave = 'manizales/cafe-a'$q$, :'ub');
select t.es('B queda "por-confirmar" por reclamar', 'select vinculo from public.prestador', 'por-confirmar', :'ub');
select t.falla('A no puede volver a reclamar el comercio que ahora tiene B',
  $q$update public.prestador set comercio_clave = 'manizales/cafe-a'$q$, :'ua', array['23505']);
select t.exito('A suelta su comercio', $q$update public.prestador set comercio_clave = null$q$, :'ua');
select t.es('A queda "sin-vincular" al soltar el comercio', 'select vinculo from public.prestador', 'sin-vincular', :'ua');
select t.exito('A vuelve a reclamar el suyo', $q$update public.prestador set comercio_clave = 'manizales/cafe-a2'$q$, :'ua');

-- Un vínculo confirmado (lo confirma un revisor con la service role; aquí, el dueño de la base).
update public.prestador set vinculo = 'confirmado' where id = :'pa';
select t.falla('A no puede soltar un comercio ya confirmado', $q$update public.prestador set comercio_clave = null$q$, :'ua');
select t.falla('A no puede cambiar a otro comercio ya confirmado', $q$update public.prestador set comercio_clave = 'manizales/otro'$q$, :'ua');
select t.exito('A puede cambiar su teléfono sin perder la confirmación', $q$update public.prestador set contacto = '3000000000'$q$, :'ua');
select t.es('sigue "confirmado" tras cambiar solo el contacto', 'select vinculo from public.prestador', 'confirmado', :'ua');
select t.exito('A cambia el nombre de su ficha confirmada', $q$update public.prestador set nombre = 'Café A (otro nombre)'$q$, :'ua');
select t.es('cambiar el nombre devuelve el vínculo a "por-confirmar"', 'select vinculo from public.prestador', 'por-confirmar', :'ua');

/* ===== 3. Expediente: módulos ============================================ */
select t.exito('A elige sus módulos', $q$update public.expediente set modulos = array['origen','seguridad']$q$, :'ua');
select t.es('quedaron guardados', $q$select array_to_string(modulos, ',') from public.expediente$q$, 'origen,seguridad', :'ua');
select t.falla('un módulo inventado se rechaza', $q$update public.expediente set modulos = array['origen','magia']$q$, :'ua', array['23514']);
select t.sin_efecto('A no puede cambiar los módulos de B', format($q$update public.expediente set modulos = array['origen'] where id = %L$q$, :'eb'), :'ua');
select t.afirma('los módulos de B siguen vacíos', (select modulos = '{}' from public.expediente where id = :'eb'));
select t.falla('A no puede mover su expediente a otro prestador', format($q$update public.expediente set prestador_id = %L$q$, :'pb'), :'ua');
select t.falla('A no puede crear expedientes (lo crea la ficha)', format($q$insert into public.expediente (prestador_id) values (%L)$q$, :'pb'), :'ua');
select t.sin_efecto('A no puede borrar expedientes', 'delete from public.expediente', :'ua');

/* ===== 4. Declaraciones ================================================== */
select t.exito('A declara un criterio', format($q$insert into public.declaracion (expediente_id, criterio_id, fecha) values (%L, 'or-legal', '2000-01-01')$q$, :'ea'), :'ua');
select t.afirma('la fecha de la declaración la fija el servidor', (select fecha = public.hoy_bogota() from public.declaracion where expediente_id = :'ea'));
select t.falla('declarar dos veces el mismo criterio falla', format($q$insert into public.declaracion (expediente_id, criterio_id) values (%L, 'or-legal')$q$, :'ea'), :'ua', array['23505']);
select t.falla('un criterio inventado se rechaza', format($q$insert into public.declaracion (expediente_id, criterio_id) values (%L, 'zz-no')$q$, :'ea'), :'ua', array['23514']);
select t.falla('A no puede declarar en el expediente de B', format($q$insert into public.declaracion (expediente_id, criterio_id) values (%L, 'or-legal')$q$, :'eb'), :'ua');
select t.exito('B declara un criterio', format($q$insert into public.declaracion (expediente_id, criterio_id) values (%L, 'so-resid')$q$, :'eb'), :'ub');
select t.es('A ve solo sus declaraciones', 'select count(*) from public.declaracion', '1', :'ua');
select t.no_ve('A no ve las declaraciones de B', 'public.declaracion', :'ua', 'authenticated', null, format('expediente_id = %L', :'eb'));
select t.sin_efecto('A no puede quitar la declaración de B', format('delete from public.declaracion where expediente_id = %L', :'eb'), :'ua');
select t.afirma('la declaración de B sigue ahí', (select count(*) = 1 from public.declaracion where expediente_id = :'eb'));
select t.sin_efecto('A no puede editar declaraciones (UPDATE)', $q$update public.declaracion set criterio_id = 'or-prov'$q$, :'ua');
select t.exito('A puede quitar su propia declaración', format('delete from public.declaracion where expediente_id = %L', :'ea'), :'ua');
select t.es('y quedó sin declaraciones', 'select count(*) from public.declaracion', '0', :'ua');

/* ===== 5. Storage: bucket privado con carpeta por prestador =============== */
\set da1 '11111111-1111-4111-8111-111111111111'
\set da2 '22222222-2222-4222-8222-222222222222'
\set da3 '33333333-3333-4333-8333-333333333333'
\set da4 '44444444-4444-4444-8444-444444444444'
\set da5 '55555555-5555-4555-8555-555555555555'
\set da6 '66666666-6666-4666-8666-666666666666'
\set da7 '77777777-7777-4777-8777-777777777777'
\set da8 '88888888-8888-4888-8888-888888888888'
\set db1 '99999999-9999-4999-8999-999999999999'

select t.exito('A sube un archivo bajo su carpeta', format($q$insert into storage.objects (bucket_id, name) values ('evidencia', %L)$q$, :'pa' || '/' || :'da1'), :'ua');
select t.exito('B sube un archivo bajo su carpeta', format($q$insert into storage.objects (bucket_id, name) values ('evidencia', %L)$q$, :'pb' || '/' || :'db1'), :'ub');
select t.falla('A no puede subir un archivo a la carpeta de B', format($q$insert into storage.objects (bucket_id, name) values ('evidencia', %L)$q$, :'pb' || '/trampa'), :'ua');
select t.falla('A no puede subir fuera de una carpeta de prestador', $q$insert into storage.objects (bucket_id, name) values ('evidencia', 'suelto.pdf')$q$, :'ua');
select t.falla('C (sin ficha) no puede subir nada', $q$insert into storage.objects (bucket_id, name) values ('evidencia', 'cualquiera/archivo')$q$, :'uc');
select t.es('A ve solo sus archivos', 'select count(*) from storage.objects', '1', :'ua');
select t.no_ve('A no ve los archivos de B', 'storage.objects', :'ua', 'authenticated', null, format('name like %L', :'pb' || '/%'));
select t.no_ve('B no ve los archivos de A', 'storage.objects', :'ub', 'authenticated', null, format('name like %L', :'pa' || '/%'));
select t.sin_efecto('A no puede sobrescribir su archivo (UPDATE)', $q$update storage.objects set name = name || 'x'$q$, :'ua');
select t.sin_efecto('A no puede borrar su archivo (DELETE)', 'delete from storage.objects', :'ua');
select t.sin_efecto('A no puede borrar el archivo de B', format('delete from storage.objects where name like %L', :'pb' || '/%'), :'ua');
select t.afirma('los archivos siguen ahí', (select count(*) = 2 from storage.objects where bucket_id = 'evidencia'));

/* ===== 6. Documentos ===================================================== */
-- Plantilla de INSERT de un documento; los parámetros con nombre cambian un solo campo.
-- (emitido/vence son expresiones SQL, no texto entre comillas.)
create function t.doc(exp uuid, prest uuid, id uuid, tipo text,
  emitido text default 'current_date - 10', vence text default 'current_date + 300',
  mime text default 'application/pdf', bytes int default 1000, sha text default null, ruta text default null,
  extra_col text default '', extra_val text default '')
returns text language sql as $$
  select format($f$insert into public.documento (id, expediente_id, tipo, archivo_nombre, archivo_mime, archivo_bytes, archivo_sha256, archivo_ruta, emitido, vence%s)
    values (%L, %L, %L, 'doc.pdf', %L, %s, %L, %L, %s, %s%s)$f$,
    extra_col, id, exp, tipo, mime, bytes, coalesce(sha, repeat('a', 64)), coalesce(ruta, prest::text || '/' || id), emitido, vence, extra_val)
$$;

-- Los archivos que usarán las pruebas ya están en el bucket (el trigger exige que el
-- archivo exista antes de referenciarlo). da8 NO se sube a propósito.
select t.exito('A sube los archivos que usará en las pruebas', format($q$
  insert into storage.objects (bucket_id, name) values
    ('evidencia', %L), ('evidencia', %L), ('evidencia', %L), ('evidencia', %L), ('evidencia', %L), ('evidencia', %L)$q$,
  :'pa' || '/' || :'da2', :'pa' || '/' || :'da3', :'pa' || '/' || :'da4', :'pa' || '/' || :'da5', :'pa' || '/' || :'da6', :'pa' || '/' || :'da7'), :'ua');

select t.exito('A sube su documento (tipo rnt)', t.doc(:'ea', :'pa', :'da1', 'rnt'), :'ua');
select t.es('queda en versión 1', format('select version::text from public.documento where id = %L', :'da1'), '1', :'ua');
select t.es('queda "en-revision"', format('select estado from public.documento where id = %L', :'da1'), 'en-revision', :'ua');
select t.afirma('subir evidencia no da sello: no hay nada aceptado', (select count(*) = 0 from public.documento where estado = 'aceptado'));

-- A no se puede auto-aceptar: ni al insertar, ni después.
select t.falla('A no puede insertar un documento ya "aceptado"',
  t.doc(:'ea', :'pa', :'da2', 'camara', extra_col => ', estado', extra_val => $v$, 'aceptado'$v$), :'ua');
select t.falla('A no puede insertar un documento "reemplazado" por su cuenta',
  t.doc(:'ea', :'pa', :'da2', 'camara', extra_col => ', estado', extra_val => $v$, 'reemplazado'$v$), :'ua');
select t.falla('A no puede insertar un documento "rechazado"',
  t.doc(:'ea', :'pa', :'da2', 'camara', extra_col => ', estado, motivo_rechazo', extra_val => $v$, 'rechazado', 'x'$v$), :'ua');
select t.falla('A no puede fijar un motivo de rechazo al subir',
  t.doc(:'ea', :'pa', :'da2', 'camara', extra_col => ', motivo_rechazo', extra_val => $v$, 'x'$v$), :'ua');
select t.falla('A no puede fijar revisado_en al subir',
  t.doc(:'ea', :'pa', :'da2', 'camara', extra_col => ', revisado_en', extra_val => ', now()'), :'ua');
select t.falla('A no puede aceptar su documento (UPDATE)', format($q$update public.documento set estado = 'aceptado' where id = %L$q$, :'da1'), :'ua');
select t.falla('A no puede cambiar el motivo ni la fecha de revisión (UPDATE)', format($q$update public.documento set revisado_en = now(), motivo_rechazo = 'x' where id = %L$q$, :'da1'), :'ua');
select t.falla('A no puede borrar su documento (DELETE)', format('delete from public.documento where id = %L', :'da1'), :'ua');
select t.afirma('el documento sigue "en-revision" y existe', (select estado = 'en-revision' and revisado_en is null from public.documento where id = :'da1'));

-- A no puede meter filas en el expediente de B.
select t.exito('B sube su documento (el archivo ya está en su carpeta)', t.doc(:'eb', :'pb', :'db1', 'rnt'), :'ub');
select t.falla('A no puede insertar documentos en el expediente de B', t.doc(:'eb', :'pb', :'da2', 'camara', ruta => :'pa' || '/' || :'da2'), :'ua');
select t.falla('A no puede apuntar un documento suyo al archivo de la carpeta de B',
  t.doc(:'ea', :'pb', :'da2', 'camara', ruta => :'pb' || '/' || :'db1'), :'ua');
select t.falla('la ruta del archivo debe llamarse como el documento (otro id de la misma carpeta)',
  t.doc(:'ea', :'pa', :'da2', 'camara', ruta => :'pa' || '/' || :'da3'), :'ua');
select t.falla('el documento debe apuntar a un archivo que existe en el bucket', t.doc(:'ea', :'pa', :'da8', 'camara'), :'ua', array['23503']);

-- Validaciones de los datos del documento.
select t.falla('un tipo de documento inventado se rechaza', t.doc(:'ea', :'pa', :'da2', 'inventado'), :'ua', array['23514']);
select t.falla('una emisión futura se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', emitido => 'current_date + 5', vence => 'null'), :'ua', array['23514']);
select t.falla('un vencimiento anterior a la emisión se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', vence => 'current_date - 50'), :'ua', array['23514']);
select t.falla('un vencimiento a más de 10 años se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', vence => $v$current_date + interval '11 years'$v$), :'ua', array['23514']);
select t.falla('un SHA-256 inválido se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', sha => 'zzz'), :'ua', array['23514']);
select t.falla('un mime que no es PDF/imagen se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', mime => 'text/html'), :'ua', array['23514']);
select t.falla('un archivo de más de 4 MB se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', bytes => 4194305), :'ua', array['23514']);
select t.falla('un archivo vacío se rechaza', t.doc(:'ea', :'pa', :'da2', 'camara', bytes => 0), :'ua', array['23514']);
select t.afirma('ninguna de esas pruebas dejó un documento a medias', (select count(*) = 2 from public.documento));

-- Versionado: la versión sube sola y lo anterior queda "reemplazado".
select t.exito('A reemplaza su RNT (versión siguiente)', t.doc(:'ea', :'pa', :'da2', 'rnt'), :'ua');
select t.es('la versión nueva es 2', format('select version::text from public.documento where id = %L', :'da2'), '2', :'ua');
select t.es('la anterior queda "reemplazado"', format('select estado from public.documento where id = %L', :'da1'), 'reemplazado', :'ua');
select t.es('la nueva nace "en-revision"', format('select estado from public.documento where id = %L', :'da2'), 'en-revision', :'ua');

-- Un revisor (la service role, por ahora) rechaza la versión 2: el rechazo se conserva como historial.
update public.documento set estado = 'rechazado', motivo_rechazo = 'Ilegible', revisado_en = now() where id = :'da2';
select t.exito('A sube una nueva versión tras el rechazo', t.doc(:'ea', :'pa', :'da3', 'rnt'), :'ua');
select t.es('es la versión 3', format('select version::text from public.documento where id = %L', :'da3'), '3', :'ua');
select t.es('el rechazado se conserva "rechazado" con su motivo',
  format('select estado || chr(124) || motivo_rechazo from public.documento where id = %L', :'da2'), 'rechazado|Ilegible', :'ua');
select t.es('la versión 1 sigue "reemplazado"', format('select estado from public.documento where id = %L', :'da1'), 'reemplazado', :'ua');

-- Un revisor acepta la 3; al subir la 4, la aceptada pasa a "reemplazado".
update public.documento set estado = 'aceptado', revisado_en = now() where id = :'da3';
select t.exito('A sube la versión 4', t.doc(:'ea', :'pa', :'da4', 'rnt'), :'ua');
select t.es('la versión aceptada anterior queda "reemplazado"', format('select estado from public.documento where id = %L', :'da3'), 'reemplazado', :'ua');
select t.es('hay 4 versiones en el historial de rnt', $q$select count(*)::text from public.documento where tipo = 'rnt'$q$, '4', :'ua');

-- Otro tipo de documento no se mezcla; la versión y la fecha de subida que mande el cliente se ignoran.
select t.exito('A sube otro tipo (cámara de comercio) con versión y fecha de subida inventadas',
  t.doc(:'ea', :'pa', :'da5', 'camara', extra_col => ', version, subido_en', extra_val => $v$, 99, '2000-01-01'$v$), :'ua');
select t.es('el trigger ignora la versión que pone el cliente', format('select version::text from public.documento where id = %L', :'da5'), '1', :'ua');
select t.afirma('la fecha de subida la fija el servidor', (select subido_en > now() - interval '1 minute' from public.documento where id = :'da5'));
select t.es('rnt no tocó a camara', format('select estado from public.documento where id = %L', :'da5'), 'en-revision', :'ua');
select t.afirma('la versión 4 de rnt sigue "en-revision"', (select estado = 'en-revision' from public.documento where id = :'da4'));

-- Aislamiento de lectura.
select t.es('A ve sus 5 documentos', 'select count(*) from public.documento', '5', :'ua');
select t.es('B ve solo el suyo', 'select count(*) from public.documento', '1', :'ub');
select t.no_ve('B no ve ningún documento de A', 'public.documento', :'ub', 'authenticated', null, format('expediente_id = %L', :'ea'));
select t.no_ve('A no ve ningún documento de B', 'public.documento', :'ua', 'authenticated', null, format('expediente_id = %L', :'eb'));
select t.sin_efecto('B no puede tocar los documentos de A (UPDATE)', format($q$update public.documento set estado = 'aceptado' where expediente_id = %L$q$, :'ea'), :'ub');
select t.sin_efecto('B no puede borrar los documentos de A (DELETE)', format('delete from public.documento where expediente_id = %L', :'ea'), :'ub');
select t.afirma('los documentos de A siguen intactos', (select count(*) = 5 from public.documento where expediente_id = :'ea'));

/* ===== 7. Auditorías: solo lectura para el prestador ===================== */
insert into public.auditoria (expediente_id, modulo, fecha, auditor) values (:'ea', 'origen', current_date, 'Auditor de prueba');
select t.es('A ve la auditoría de su expediente', 'select count(*) from public.auditoria', '1', :'ua');
select t.es('B no ve la auditoría de A', 'select count(*) from public.auditoria', '0', :'ub');
select t.falla('A no puede registrarse una auditoría', format($q$insert into public.auditoria (expediente_id, modulo, fecha, auditor) values (%L, 'origen', current_date, 'yo mismo')$q$, :'ea'), :'ua');
select t.sin_efecto('A no puede borrar su auditoría', 'delete from public.auditoria', :'ua');
select t.falla('A no puede editar su auditoría', $q$update public.auditoria set auditor = 'yo'$q$, :'ua');

/* ===== 8. anon: no ve ni toca nada ======================================= */
select t.no_ve('anon no ve prestador', 'public.prestador', null, 'anon');
select t.no_ve('anon no ve expediente', 'public.expediente', null, 'anon');
select t.no_ve('anon no ve documento', 'public.documento', null, 'anon');
select t.no_ve('anon no ve declaracion', 'public.declaracion', null, 'anon');
select t.no_ve('anon no ve auditoria', 'public.auditoria', null, 'anon');
select t.no_ve('anon no ve consentimiento', 'public.consentimiento', null, 'anon');
select t.no_ve('anon no ve comercio_reclamo', 'public.comercio_reclamo', null, 'anon');
select t.no_ve('anon no ve los archivos de evidencia', 'storage.objects', null, 'anon', null, $f$bucket_id = 'evidencia'$f$);
select t.falla('anon no puede insertar fichas', format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio) values (%L, 'anon', 'x', 'manizales')$q$, :'uc'), null, array['42501'], 'anon');
select t.falla('anon no puede subir archivos', $q$insert into storage.objects (bucket_id, name) values ('evidencia', 'x/y')$q$, null, array['42501'], 'anon');
select t.falla('anon no puede registrar consentimientos', format($q$insert into public.consentimiento (usuario_id, version) values (%L, 'v')$q$, :'ua'), null, array['42501'], 'anon');

/* ===== 9. Sesión sin identidad (auth.uid() es null) ====================== */
select t.es('auth.uid() es null con un JWT sin "sub"', 'select coalesce(auth.uid()::text, ''null'')', 'null', null, 'authenticated');
select t.no_ve('sin uid no ve prestador', 'public.prestador');
select t.no_ve('sin uid no ve expediente', 'public.expediente');
select t.no_ve('sin uid no ve documento', 'public.documento');
select t.no_ve('sin uid no ve declaracion', 'public.declaracion');
select t.no_ve('sin uid no ve auditoria', 'public.auditoria');
select t.no_ve('sin uid no ve consentimiento', 'public.consentimiento');
select t.no_ve('sin uid no ve comercio_reclamo', 'public.comercio_reclamo');
select t.no_ve('sin uid no ve archivos de evidencia', 'storage.objects');
select t.falla('sin uid no puede crear fichas', format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio) values (%L, 'x', 'x', 'manizales')$q$, :'uc'), null);
select t.falla('sin uid no puede registrar consentimientos', format($q$insert into public.consentimiento (usuario_id, version) values (%L, 'v')$q$, :'uc'), null);
select t.falla('sin uid no puede subir archivos', $q$insert into storage.objects (bucket_id, name) values ('evidencia', 'x/y')$q$, null);

/* ===== 10. Revisor (reserva TER-38) ====================================== */
\set claims_revisor '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","app_metadata":{"rol":"revisor"}}'
\set claims_falso   '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated","user_metadata":{"rol":"revisor"},"rol":"revisor"}'

select t.es('un revisor (app_metadata) ve las dos fichas', 'select count(*) from public.prestador', '2', :'ur', 'authenticated', :'claims_revisor'::jsonb);
select t.es('un revisor ve todos los documentos', 'select count(*) from public.documento', '6', :'ur', 'authenticated', :'claims_revisor'::jsonb);
select t.es('un revisor ve los archivos de evidencia', 'select count(*) from storage.objects', '8', :'ur', 'authenticated', :'claims_revisor'::jsonb);
select t.es('un revisor ve las declaraciones', 'select count(*) from public.declaracion', '1', :'ur', 'authenticated', :'claims_revisor'::jsonb);
select t.falla('un revisor todavía NO puede aceptar documentos (llega con TER-38)',
  format($q$update public.documento set estado = 'aceptado' where id = %L$q$, :'da4'), :'ur', array['42501'], 'authenticated', :'claims_revisor'::jsonb);
select t.falla('un revisor no puede borrar documentos', format('delete from public.documento where id = %L', :'da4'), :'ur', array['42501'], 'authenticated', :'claims_revisor'::jsonb);
select t.falla('un revisor no puede crear fichas', format($q$insert into public.prestador (usuario_id, nombre, tipo, municipio) values (%L, 'x', 'x', 'manizales')$q$, :'ur'), :'ur', array['42501'], 'authenticated', :'claims_revisor'::jsonb);
select t.no_ve('"rol" en user_metadata (lo edita el propio usuario) NO da acceso de revisor', 'public.prestador', :'ur', 'authenticated', :'claims_falso'::jsonb);
select t.no_ve('"rol" suelto en el JWT NO da acceso de revisor', 'public.documento', :'ur', 'authenticated', :'claims_falso'::jsonb);
select t.es('A con un claim de revisor falsificado en user_metadata sigue viendo solo lo suyo', 'select count(*) from public.prestador', '1', :'ua',
  'authenticated', format('{"sub":"%s","role":"authenticated","user_metadata":{"rol":"revisor"}}', :'ua')::jsonb);

-- Comprobación de cordura: la service role (revisor por ahora) sí ve todo.
select t.es('la service role ve las dos fichas (cordura)', 'select count(*) from public.prestador', '2', null, 'service_role');

/* ===== Resultado ========================================================= */
\o
select (case when ok then 'ok     ' else 'FALLO  ' end) || nombre || coalesce(case when ok then '' else '   -> ' || detalle end, '')
  from t.res order by n;

select format('%s pruebas, %s fallos', count(*), count(*) filter (where not ok)) as resumen from t.res \gset
\echo
\echo :resumen

do $$
begin
  if exists (select 1 from t.res where not ok) then
    raise exception 'La suite de RLS tiene fallos';
  end if;
end $$;
