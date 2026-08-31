# Índice de reactivación — Caldas, sismo del 10 de agosto de 2026

La plataforma mide y prioriza la reactivación del comercio, la gastronomía y el
turismo de los municipios afectados, y usa ese dato al presentarle un plan al
visitante. **Corre con cifras ya publicadas y citadas — sin "pendientes".**

## Piezas

| Pieza | Ruta / archivo |
|---|---|
| Motor del índice | `lib/reactivacion.ts` |
| Tablero público | `/reactivacion` |
| Priorización de itinerarios | `app/api/plan/route.ts` |
| Panel "Impacto de tu plan" en el demo | `components/demo/DemoExperience.tsx` |
| Slide del deck | `components/slides/03c-reactivacion.tsx` |
| Sobrescritura con datos municipales | `data/reactivacion/*.csv` (README) |

## Fuentes (4, todas conectadas)

| Fuente | Dato | Corte |
|---|---|---|
| **Directorio "Es natural ayudar a Caldas"** | 71 comercios afectados por municipio y sector; canal de venta activo; cierre declarado | 2026-08-31 |
| **Censo Único Empresarial** (Confecámaras · Cámara de Comercio de Manizales por Caldas) | 48,4 % de las empresas afectadas fuera de servicio · 85,8 % con afectación · 49,6 % grave/crítica · 91,9 % microempresas · 87 % comercio y servicios | ago-2026 |
| **COTELCO Caldas** | Manizales: 4.500 de 7.100 camas habilitadas (63 % de capacidad); 85 de 170 establecimientos de alojamiento afectados | 2026-08-14 |
| **Monitoreo de prensa regional** (La Patria, BC Noticias, Eje21, El Tiempo) | Fundadores 80 % de marcas · Cable Plaza ~50 % de locales · Parque Caldas (260 locales) cerrado · Riosucio ~60 empresarios con la Cámara | ago-2026 |

Todas las URLs están en `HECHOS_VERIFICADOS` (`lib/reactivacion.ts`) y se
muestran en el tablero.

## Cómo se calcula el índice (0–100) por municipio

| Sub-indicador | Peso | Origen | Calidad |
|---|---|---|---|
| Comercio operativo | 60 % | 100 − 48,4 % = **51,6 %** (censo Confecámaras) — o el censo municipal de la Cámara si hay CSV | estimado / verificado |
| Canal de venta activo | 15 % | % de comercios del directorio con web, redes o teléfono (por municipio) | verificado |
| Alojamiento operativo | 25 % | Manizales: 63 % (COTELCO) — resto: referencia departamental o CSV de COTELCO | verificado / estimado |

Con una penalización leve por los cierres declarados en el directorio. Cada
valor se marca **verificado** o **estimado**; nunca "pendiente". Los municipios
sin comercio afectado en el directorio se marcan "Sin comercio afectado
registrado".

## Priorización de itinerarios

`prioridad(municipio)` = densidad de comercio afectado + cierres declarados +
rezago del índice. El modo "Sorpréndeme" arma la ruta con los municipios de
mayor prioridad; cada día muestra cuántos comercios afectados hay allí; el
resultado incluye el panel "Impacto de tu plan".

## Cuando lleguen datos municipales finos

Basta dejar un CSV en `data/reactivacion/`:
- `camara-comercio.csv` — reapertura del comercio por municipio → el sub-indicador de comercio pasa a "verificado".
- `cotelco.csv` — capacidad hotelera por municipio → alojamiento por municipio.

## Siguientes pasos

1. Solicitar a la Cámara de Comercio y a COTELCO el desglose municipal del censo.
2. Conectar la analítica de `/demo` como indicador de demanda enrutada.
3. Check-in semanal por WhatsApp al comercio para el estado de reapertura en vivo.
