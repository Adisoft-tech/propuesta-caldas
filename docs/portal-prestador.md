# Portal del prestador (TER-36): datos, seguridad y API

El prestador (negocio turístico) se registra con su correo, reclama su ficha del
directorio, elige módulos de sellos, sube documentos con vigencia y hace
declaraciones. **Subir evidencia no da sello**: el nivel "confirmado" solo cuenta
documentos que un revisor acepte (TER-38, pendiente).

Una sola interfaz de datos (`lib/prestador/repo.ts`), dos implementaciones:

| Modo | Cuándo | Qué usa |
|---|---|---|
| `supabase` | existen `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Auth (OTP), Postgres con RLS, Storage privado |
| `local` | solo si `NODE_ENV !== 'production'` y no corre en Vercel | `.data/portal/` (ignorado por git), cookie firmada, código de acceso visible |
| `apagado` | todo lo demás (**hoy, producción**) | nada: `getRepo()` lanza `PortalApagadoError`, la API responde 503 |

El modo local **nunca** se activa en producción ni en Vercel (previews incluidas).

## Correr en modo local

```bash
npm run dev            # sin variables de Supabase => modo local
```

- El código de 6 dígitos no se envía por correo: el repo lo devuelve en `codigoDePrueba`
  para mostrarlo en pantalla. Vence a los 10 minutos y admite 5 intentos.
- Datos en `.data/portal/db.json`; archivos en `.data/portal/archivos/<prestador>/<documento>`.
  Para empezar de cero: `rm -rf .data/portal`.
- Aplica las mismas reglas que la base de datos, pero **sin RLS ni correo real**: no sirve
  para nada fuera de desarrollo.

## Pruebas

```bash
node --test lib/prestador/*.test.ts      # validaciones, estados y niveles (Node 24, sin compilar)
bash supabase/tests/run_local.sh         # suite de RLS contra un Postgres temporal
```

La suite de RLS crea un clúster Postgres temporal con `initdb` (solo socket Unix, puerto
libre), simula lo mínimo de Supabase (`anon`/`authenticated`/`service_role`, `auth.uid()`
y `auth.jwt()` leyendo `request.jwt.claims`, `storage.objects`), aplica la migración dos
veces (idempotencia), ejecuta `supabase/tests/rls_portal.sql` como cada usuario
(`SET ROLE` + claims) y lo borra todo. Sale con código distinto de 0 si algo falla.
Requiere Postgres instalado (`brew install postgresql@17`); no usa Docker.

## API de archivos

- `POST /api/prestador/documentos` (multipart: `tipo`, `emitido`, `vence?`, `referencia?`,
  `archivo`). Responde un `Resultado<DocumentoSubido>`. Límite: 4 MB, 20 subidas por minuto por IP.
  El tipo del archivo se decide por sus bytes (PDF, JPEG, PNG o WebP), no por el `Content-Type`.
- `GET /api/prestador/documentos/[id]`: bytes de un documento **propio** (`inline`, `nosniff`,
  `private, no-store`). Un documento ajeno o inexistente da el mismo 404.
- Con el portal apagado, ambos responden 503.

`proxy.ts` (Next 16 llamó `proxy` al antiguo `middleware`) solo mira `/prestador/:path*`:
públicas `/prestador`, `/prestador/entrar`, `/prestador/privacidad` y `/prestador/ayuda`;
el resto exige sesión y, sin ella, redirige a `/prestador/entrar`. No toca el resto del sitio.

## Qué hace la base de datos (supabase/migrations/20261201000000_portal_prestador.sql)

- RLS **activado y forzado** en las 7 tablas; `anon` no tiene permiso sobre nada.
- El prestador **no puede** aceptar, rechazar, editar ni borrar documentos (solo insertar
  'en-revision'); no puede editar ni borrar su consentimiento; no escribe `vinculo`.
- Reemplazar un documento = versión siguiente (trigger); el rechazado queda en el historial.
- Reclamar un comercio lo deja `por-confirmar`; un comercio solo lo reclama un prestador
  (`unique`). `comercios_reclamados()` devuelve solo claves, sin decir quién.
- Storage: bucket privado `evidencia`, carpeta `<prestador_id>/…`, sin UPDATE ni DELETE.
- Reserva para el revisor (TER-38): lectura para `app_metadata.rol = 'revisor'`. La escritura
  (aceptar/rechazar, confirmar vínculos, registrar auditorías) se hace hoy solo con la service role.

## Poner el portal en marcha con Supabase (pasos para quien configure)

El portal sigue **apagado en producción hasta completar el paso 6**.

1. **Crear el proyecto** en supabase.com (región cercana, p. ej. São Paulo). Guardar la
   contraseña de la base en un gestor de contraseñas.
2. **Aplicar la migración**: pegar `supabase/migrations/20261201000000_portal_prestador.sql`
   en *SQL Editor* y ejecutarla (o `supabase db push` con la CLI). Es idempotente.
   Comprobar en *Storage* que existe el bucket `evidencia` y que es **privado**.
3. **Plantilla del correo OTP**: *Authentication > Emails > Magic Link* (y *Confirm signup*):
   que el cuerpo muestre el código y no el enlace, p. ej. `Tu código para Ruta Confiable es: {{ .Token }}`.
   El prestador lo escribe en el portal. En *Authentication > Providers > Email* dejar
   habilitado el correo y fijar la longitud del código en 6 (`OTP length`) y su vigencia (≤ 10 min).
4. **SMTP propio (Resend)**: *Authentication > SMTP Settings*: host `smtp.resend.com`,
   puerto 465, usuario `resend`, contraseña = una API key de Resend, remitente
   `Ruta Confiable <hello@adisoftco.com>`. Requiere el dominio `adisoftco.com` verificado en
   Resend (el mismo de `RESEND_FROM`). Sin SMTP propio, Supabase solo envía unos pocos correos por hora.
5. **URL del sitio**: *Authentication > URL Configuration*: poner el dominio de producción en *Site URL*.
6. **Variables de entorno** en Vercel (Production y Preview), y en `.env.local` para probar:
   `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings > API).
   **No** usar la service role key en la app. Redesplegar: el portal pasa de `apagado` a `supabase`.
7. **Primera prueba real** (ver "No probado" abajo): entrar con un correo propio, aceptar el
   consentimiento, crear la ficha, subir un PDF y leerlo; con un segundo correo, comprobar que
   no ve nada del primero (la suite local ya lo prueba en Postgres, pero no en Supabase).
8. **Revisores (TER-38)**: se les asigna `app_metadata.rol = 'revisor'` con la service role
   desde el panel/Edge Function. Nunca `user_metadata`: lo edita el propio usuario.

## NO probado contra un Supabase real

Aún no hay proyecto Supabase, así que estas piezas están escritas y tipadas contra las
versiones instaladas (`@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.120.0) pero **no
han corrido contra un servicio real**:

- `lib/prestador/repo.supabase.ts` completo (Auth OTP, consultas PostgREST, subida/descarga en Storage).
- El envío real del correo con el código (plantilla, SMTP, límites de Supabase).
- El flujo de cookies de sesión y el refresco de `proxy.ts` con tokens reales.
- Que el rol `postgres` de Supabase ejecute las funciones `SECURITY DEFINER` pasando por
  encima de RLS (lo normal: tiene `BYPASSRLS`; en la prueba local es superusuario).
- Que el trigger de documentos vea el archivo recién subido en `storage.objects` (se prueba
  con una simulación mínima de esa tabla).

Sí está probado: la migración y su RLS en Postgres 17 real (suite local), las validaciones
(pruebas unitarias) y el modo local de punta a punta con curl.

## Riesgos y pendientes conocidos

- **Suplantación por reclamo**: reclamar deja `por-confirmar`, pero mientras Adisoft no lo
  confirme, el reclamo bloquea ese comercio para su dueño real. Hace falta (TER-38) un camino
  para que un administrador libere un reclamo indebido.
- **Archivos huérfanos**: si la subida a Storage funciona y el registro del documento falla, queda un
  archivo privado sin fila (el usuario no puede borrarlo a propósito). Conviene una limpieza periódica.
- **Límite de ritmo en memoria** (`lib/ratelimit.ts`): por instancia, como el resto del sitio.
- El texto de consentimiento (`CONSENTIMIENTO_VERSION`) es un borrador hasta la revisión legal (TER-24).
- Si cambian los ids de documentos, módulos o criterios en `lib/sellos.ts`, hay que añadir una
  migración que actualice los `CHECK` correspondientes.
