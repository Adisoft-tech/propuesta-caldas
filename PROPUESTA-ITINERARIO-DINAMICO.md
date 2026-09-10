# Nueva propuesta — Itinerario editable + envío por correo

Amplía la experiencia `/demo` para que el itinerario deje de ser un resultado
fijo: el viajero **lo ajusta**, ve a los **operadores de turismo afectados por el
sismo dentro de cada día**, y al aprobarlo **lo recibe en su correo** — con un
**calendario (.ics)** si indica fechas. Todo sobre el mismo motor y el mismo
catálogo real. Sin datos inventados.

## Qué se agregó

### 1. Itinerario editable

- **Copia editable en el cliente.** `components/demo/DemoExperience.tsx` guarda un
  `draft` del plan (clon del que devuelve `/api/plan`). Un botón **"Editar
  itinerario" / "Listo"** activa el modo edición.
- **Quitar** cualquier ficha (actividad, restaurante, alojamiento, operador) con
  la papelera de su fila.
- **Agregar del catálogo.** Cada sección ofrece un botón "Del catálogo" con
  fichas **reales** que el motor ya trajo y que no se están mostrando ese día
  (`PlanDay.opciones`). Se piden por adelantado, así el editor funciona igual que
  el resto de la demo: sin llamadas nuevas.
- **Agregar a mano.** Para un lugar que no está en el catálogo: nombre, tipo y
  ubicación. Queda marcado **"Agregado por ti"** (`origen: 'personalizado'`) — se
  distingue con claridad de lo que viene del catálogo oficial.

### 2. Operadores de turismo afectados, en la misma línea del itinerario

- **`lib/comercios-sismo.ts`** — el directorio de `esnaturalayudaracaldas.com`
  (99 negocios, 2026-09-10) ahora marca `esOperador` en los negocios dedicados a
  **viajes, tours y operación turística** (agencias, guías, transporte turístico,
  experiencias). Curado a partir del texto real de cada ficha.
- **`app/api/plan/route.ts`** — cada día trae `operadores`: los operadores del
  municipio afectados por el sismo, priorizando los que conservan canal de venta.
  El resto queda en `opciones.operadores` para el editor.
- **`components/demo/DemoExperience.tsx`** — dentro de la columna del día, una
  sección **"Operadores de turismo afectados"** con negocio, categoría, producto,
  dirección declarada y enlace de contacto ("Apoyar"). En modo edición se pueden
  quitar y agregar.

### 3. Envío del itinerario aprobado al correo

- **`app/api/enviar/route.ts`** (`runtime = 'nodejs'`) — recibe el plan editado,
  el correo, el nombre opcional y la fecha opcional; arma el correo HTML y, si
  hay fecha, el `.ics`.
- **`lib/enviar.ts`**
  - `buildEmailHtml` — correo con marca "Caldas es Natural · Adisoft": una tarjeta
    por día con narrativa, qué hacer, plato típico, dónde comer, dónde dormir,
    operadores locales y comercio afectado; enlaces reales a las fichas y a Google
    Maps; nota de impacto de la ruta.
  - `buildIcs` — iCalendar RFC 5545: un evento de día completo por cada día del
    plan, consecutivos desde la fecha de inicio. Compatible con Gmail, Outlook y
    Apple Calendar.
- **Proveedor: Resend.** Si `RESEND_API_KEY` está configurada, el correo sale
  (`from` = `RESEND_FROM` o el remitiente sandbox de Resend). Si **no** hay
  proveedor, la respuesta trae el `.ics` en base64 y el cliente ofrece
  **descargarlo** — misma lógica de degradación elegante que la narrativa IA.
- **`components/demo/DemoExperience.tsx`** — al final del itinerario, "Aprueba y
  recibe tu itinerario": correo (obligatorio), nombre (opcional) y la casilla
  **"¿Ya tienes fechas para el viaje?"**. Si se marca, aparece la fecha de inicio
  y el correo lleva el calendario; si no se marca, no se agenda nada.

## Contrato (`lib/plan.ts`)

- `PlanItem.origen?: 'catalogo' | 'operador' | 'personalizado'` (ausente = catálogo).
- `PlanComercio.direccion?`, `PlanComercio.operador?`.
- `PlanDay.operadores?: PlanComercio[]`, `PlanDay.opciones?` (fichas extra para el
  editor: `items`, `comer`, `dormir`, `operadores`).
- `EnviarRequest` / `EnviarResponse` — plan + correo + nombre + `fechaInicio`
  opcional; respuesta con `enviado`, `reason` e `ics` en base64.

## Configuración

`.env` (no versionado; ver `.env.example`):

```
RESEND_API_KEY=
RESEND_FROM="Caldas es Natural <onboarding@resend.dev>"
```

Sin `RESEND_API_KEY` la demo sigue funcionando: ofrece el `.ics` para descargar.

## Sin datos inventados

- Las fichas del editor ("Del catálogo") son las mismas del catálogo real de
  `esnatural.caldas.gov.co`.
- Los operadores salen del directorio público del sismo; su marca `esOperador` se
  basa en el texto real de cada ficha.
- Lo que agrega el usuario a mano queda rotulado "Agregado por ti".
- El correo y el `.ics` solo reordenan y envían lo que ya está en el plan.
