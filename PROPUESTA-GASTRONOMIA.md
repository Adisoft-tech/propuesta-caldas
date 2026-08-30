# Nueva propuesta — Gastronomía y economía del visitante

Ampliación de la capa de IA sobre *Caldas es Natural*: además de destinos y planes
de turismo, la solución incorpora **gastronomía por municipio**, **señales de
demanda para hoteles y operadores** y el **directorio del sismo** como fuente de
comercio local. Todo sobre lo ya construido — el mismo motor de deck y el mismo
generador de itinerarios.

## Rediseño de la experiencia `/demo` (2026-08)

- **Sin panel izquierdo.** Se eliminó el `BrandPanel` ("Arma tu viaje por Caldas")
  y el fork móvil/escritorio (`useIsDesktop`): un solo layout responsive en una
  tarjeta ancha (`max-w-[1100px]`).
- **Flujo de preguntas.** Stepper "Paso N de 9" con la etiqueta del paso, botón
  **Atrás** que conserva lo respondido, y confirmación visual del toque antes de
  avanzar.
- **Resultados por día en columnas.** Fila horizontal de columnas (una por día)
  con scroll horizontal y scroll interno por columna — se acaba el scroll vertical
  infinito. Debajo, a todo el ancho: el mapa de la ruta y las acciones.
- **Ubicación de cada lugar + iconos.** Cada ficha (actividad, restaurante,
  hotel, agencia) muestra su **dirección** (o "Municipio, Caldas"), y las
  experiencias muestran dificultad y duración; los prestadores, valoración y
  contacto. Icono por tipo: experiencia, gastronomía, alojamiento, agencia.
- **API enriquecida** (`PlanItem`): `kind`, `lugar`, `lat`/`lng` (pin exacto en
  Google Maps cuando existe), `dificultad`, `duracion`, `rating`, `tel`/`whatsapp`/
  `web`, `desc`; `PlanDay.subregion`. Todo del `acf` real del catálogo — sin
  inventar. Una salvaguarda descarta coordenadas fuera de Colombia (el catálogo
  tenía un mirador con lat/lng de Chipre).

## Qué se agregó

### 1. Gastronomía por municipio

- **`lib/gastronomia.ts`** — los 27 municipios de Caldas con su plato típico o
  "lo que más se come", una nota de una frase y la subregión. Dato **curado con
  fuentes citadas** (`FUENTES_GASTRONOMIA`), no inventado. Donde una fuente no
  documenta un plato propio del municipio se usa el de su subregión, señalado
  como tal.
- **`app/api/plan/route.ts`** — cada día del itinerario ahora trae:
  - `plato` — del mapa curado.
  - `comer` — hasta 2 fichas **reales** de `categorias_servicios=18` (Gastronomía,
    266 fichas en el catálogo) del municipio.
  - `dormir` — hasta 2 fichas **reales** de `categorias_servicios=19` (Alojamiento,
    375 fichas).
- **`components/demo/DemoExperience.tsx`** — la tarjeta de cada día muestra
  "Plato típico", "Dónde comer" y "Dónde dormir" con enlace a la ficha real y a
  Google Maps. El texto para compartir por WhatsApp incluye el plato.
- **Mapa de la ruta** — al final del itinerario, un mapa de Google embebido (sin
  API key, vía `?saddr&daddr&output=embed`) con **cada municipio recomendado
  señalado** y la ruta en coche que los une, para que el turista vea qué tan
  lejos está cada uno. `mapsEmbedUrl` en `PlanResponse`.
- **Imagen de referencia del plato** — cada bloque de plato típico muestra una
  foto de referencia (`FOTO_POR_SLUG` en `lib/gastronomia.ts` → `public/gastronomia/`),
  agrupada por tipo de preparación (sopa, asado, frito de río, dulce, pan…).
  Fotos de dominio libre / CC de Wikimedia Commons, descargadas y servidas
  localmente. La UI la rotula "Imagen de referencia" (no es del restaurante).

Ejemplos verificados en el prototipo: Aguadas → *Pionono* + fichas
"Piononos D Gloria" / "Piononos Monterrey"; Salamina → *Macana y huevos al vapor*;
La Dorada → *Viudo de pescado de río*; Riosucio → *Cena de gallina en hojas de bijao*.

### 2. Señales de demanda para hoteles y operadores

Sexto agente de IA (`components/slides/08-agentes.tsx`). Lee lo que **ya es
público** —webs de hoteles y operadores, motores de reserva, tarifarios, reseñas
y fecha de reseñas, redes— y estima **presión de demanda, ocupación y
estacionalidad** por municipio y temporada.

**Límite honesto:** son *estimaciones a partir de señales públicas*, nunca cifras
oficiales de ocupación. Coherente con la slide "El límite honesto" (no cotiza, no
reserva, no confirma cupos). La salida alimenta el tablero de inteligencia de
destino, etiquetada como estimación.

### 3. Directorio del sismo — "Es natural ayudar a Caldas"

- **`lib/comercios-sismo.ts`** — 63 comercios de
  [esnaturalayudaracaldas.com](https://esnaturalayudaracaldas.com/) afectados por
  el sismo del 10 de agosto de 2026, extraídos del directorio público el
  2026-08-28. En 14 municipios: Manizales (24), Riosucio (9), Villamaría (8),
  Chinchiná (7), Aguadas, Filadelfia, Marulanda, Neira, Viterbo (2 c/u),
  La Merced, Pácora, Palestina, Pensilvania, Victoria (1 c/u).
- El itinerario cruza estos comercios por municipio: el visitante ve a quién
  comprarle en cada municipio que visita, con enlace de contacto (WhatsApp,
  Instagram o teléfono del directorio). Solo se muestra la primera vez que
  aparece el municipio en la ruta.

## De dónde sale el dato (más allá del catálogo)

Nueva slide `components/slides/07b-fuentes.tsx`:

| Fuente | Qué aporta | Acceso |
|---|---|---|
| Caldas es Natural · API pública | 266 Gastronomía · 375 Alojamiento · 173 Agencias | Ya operando |
| Es natural ayudar a Caldas | 63 comercios del sismo en 14 municipios | Público — ya integrado |
| Cámaras de Comercio · censo post-sismo | Línea base de comercio formal afectado por municipio | Con convenio |
| Webs y motores de reserva | Señal de capacidad y disponibilidad de hoteles/operadores | Público |
| Reseñas y fichas de mapa (Google Maps, redes) | Proxy de afluencia y estacionalidad | Público |
| Prensa regional + "Sabores de Caldas" (Gobernación) | Ancla el plato típico de cada municipio | Con cita |

Todas son fuentes abiertas o de convenio con entidades públicas. La capa las lee
y las cruza; no scrapea datos privados ni compra bases de terceros.

## Fuentes de la gastronomía (citadas en `lib/gastronomia.ts`)

- Nautilus — Gastronomía del Viejo Caldas por subregión
- Quehacer Cultural — Qué se come en Caldas
- Lifeder — Platos típicos de Caldas
- BC Noticias — Cocina tradicional de Caldas
- Radio Nacional — Cinco platos de Salamina
- Semana — El pescado de La Dorada
- Caldas es Natural — fichas de destinos

## Archivos tocados

```
lib/gastronomia.ts            (nuevo)  27 municipios + fuentes
lib/comercios-sismo.ts        (nuevo)  63 comercios del directorio del sismo
lib/plan.ts                            + PlanPlato, PlanComercio, campos en PlanDay
app/api/plan/route.ts                  + Gastronomía/Alojamiento por zona, plato, comercios
components/demo/DemoExperience.tsx      + secciones Plato típico / Dónde comer / dormir / sismo
components/slides/03b-gastronomia.tsx  (nuevo)  slide "La capa se amplía"
components/slides/07b-fuentes.tsx      (nuevo)  slide "De dónde sale el dato"
components/slides/07-funcionalidades.tsx        + 4 funcionalidades nuevas
components/slides/08-agentes.tsx                + 6º agente (señales de demanda)
components/slides/index.ts                      + registro de las 2 slides
components/slides-equipo/04b-capa-gastronomia.tsx (nuevo)  plan de trabajo interno
components/slides-equipo/index.ts                + registro
```

## Perfil ampliado — 9 preguntas

El onboarding pasó de 4 a **9 preguntas** para un plan más personalizado. Las
nuevas (steps `ritmo`, `esfuerzo`, `alojamiento`, `sabores`, `transporte` en
`DemoExperience.tsx`; campos en `PlanRequest`) sí cambian el resultado:

| Pregunta | Efecto real en `app/api/plan/route.ts` |
|---|---|
| Ritmo | 2 / 3 / 4 planes por día (`maxItems`) |
| Esfuerzo físico | Sesga el ranking de experiencias: `suave` penaliza trekking / deportes extremos y premia pueblear, cultura, termales; `exigente` al revés (`HARD_TIPOS` / `GENTLE_TIPOS`) |
| Alojamiento | Sesga la ficha de Alojamiento: hotel en el pueblo vs. finca / glamping / cabaña (regex sobre el título) |
| Sabores | Sesga la ficha de Gastronomía: tradicional / dulce y repostería / café |
| Transporte | `operador` añade una Agencia local a cada día; `publico` y `operador` agregan una nota |

## Regla que se mantiene

Sin datos inventados. El plato típico está curado con fuentes citadas; las fichas
de restaurantes, cafés y hoteles son reales del catálogo; el directorio del sismo
es copia de un directorio público; las señales de demanda se declaran como
estimaciones. Si no hay respaldo, el sistema lo dice.
