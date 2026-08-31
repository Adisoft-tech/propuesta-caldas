# Índice de reactivación — Caldas, sismo del 10 de agosto de 2026

La plataforma no solo arma itinerarios: **mide y prioriza la reactivación** del
comercio, la gastronomía y el turismo de los municipios afectados, y usa ese
dato al momento de presentarle un plan al visitante.

## Qué se implementó

| Pieza | Ruta / archivo | Estado |
|---|---|---|
| Motor del índice | `lib/reactivacion.ts` | ✅ |
| Tablero público | `/reactivacion` (`app/reactivacion/page.tsx`) | ✅ |
| Priorización de itinerarios | `app/api/plan/route.ts` | ✅ |
| Panel "Impacto de tu plan" en el demo | `components/demo/DemoExperience.tsx` | ✅ |
| Contrato de ingesta (CSV por entidad) | `data/reactivacion/README.md` + plantillas | ✅ |
| Set de demostración | `data/reactivacion/EJEMPLO/` (con `REACTIVACION_DEMO=1`) | ✅ |
| Slide del deck | `components/slides/03c-reactivacion.tsx` | ✅ |

## Cómo funciona

### Fuentes
| Fuente | Entidad | Aporta | Hoy |
|---|---|---|---|
| Directorio "Es natural ayudar a Caldas" | esnaturalayudaracaldas.com | Comercios afectados por municipio y sector, canal de venta activo, cierre declarado | **conectada** (71 fichas) |
| Censo de pérdidas | Cámara de Comercio de Manizales por Caldas | Negocios afectados/reabiertos, empleo formal, pérdida estimada | pendiente — `data/reactivacion/camara-comercio.csv` |
| Ocupación hotelera | COTELCO Caldas | Ocupación del mes vs. base | pendiente — `cotelco.csv` |
| Recaudo de Industria y Comercio | Secretarías de Hacienda municipales | Recaudo ICA vs. base | pendiente — `hacienda.csv` |
| Encuesta de reactivación | Secretaría de Turismo de Caldas | Estado operativo, días de operación, necesidad para reabrir | pendiente — `turismo-encuesta.csv` |
| Demanda enrutada | Adisoft · `/demo` | Itinerarios, planes compartidos, clics a ficha | pendiente — analítica de `/demo` o `plataforma.csv` |

Cada entidad conecta su dato **dejando un CSV** en `data/reactivacion/` con el
nombre y las columnas del README. Sin tocar código, sin desplegar.

### Índice compuesto
Promedio ponderado de los sub-indicadores **disponibles**, con su cobertura:

| Sub-indicador | Peso | Fuente |
|---|---|---|
| Reapertura del comercio | 40% | Cámara › Encuesta de Turismo |
| Empleo formal recuperado | 20% | Cámara |
| Ocupación hotelera | 15% | COTELCO |
| Recaudo de Industria y Comercio | 15% | Hacienda |
| Demanda turística enrutada | 10% | Plataforma |

**Sin datos inventados:** el directorio NO alimenta el sub-indicador de reapertura
(su señal de cierre en texto libre es demasiado débil y daría una lectura
falsamente optimista). Sin un feed oficial, el índice del municipio queda en
"sin datos suficientes" y solo se muestran los hechos reales del directorio
(nº de comercios afectados, con canal de venta, con cierre declarado).

### Prioridad de enrutamiento (dato real hoy)
`prioridad(municipio)` 0–100 = densidad de comercio afectado (directorio) +
proporción de cierres declarados + rezago del índice. Los itinerarios en modo
"Sorpréndeme" **priorizan los municipios con mayor prioridad**, y cada día del
plan muestra cuántos comercios afectados hay allí. El resultado incluye un panel
"Impacto de tu plan": municipios afectados en la ruta, comercios del directorio
que toca, índice promedio y fuentes conectadas. Si la selección del usuario no
toca comercio afectado, se sugiere sumar los municipios prioritarios.

## Modo demostración

`REACTIVACION_DEMO=1 npm run dev` — el índice lee `data/reactivacion/EJEMPLO/`
(cifras **ilustrativas**, el tablero lo advierte en rojo) para poder mostrar el
tablero completo antes de conectar las fuentes oficiales.

## Siguientes pasos

1. Convenios de datos: Cámara (censo + empleo), COTELCO (ocupación), Hacienda
   municipal (recaudo), Secretaría de Turismo (encuesta al prestador).
2. Conectar la analítica de `/demo` directamente al indicador de demanda.
3. Check-in semanal por WhatsApp al comercio para el estado de reapertura en vivo.
4. Alertas de brecha: demanda sin oferta reabierta → prioriza la ayuda.
