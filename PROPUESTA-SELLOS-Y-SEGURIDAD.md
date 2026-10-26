# Prototipo — Sellos de confianza y seguridad del destino (Reto 3.3, TerritorioLAB)

Responde al Reto 3.3 *Plataforma de inteligencia territorial y sellos de confianza
verificables* (Dimensión 3, Gobernación de Caldas / SDEI). Prototipo funcional dentro
del demo: **no emite sellos reales**. Sin datos inventados: donde no hay fuente real
se dice, y los prestadores de ejemplo son ficticios y están rotulados "ejemplo".

## Qué hay

| Pieza | Dónde | Qué hace |
|---|---|---|
| Modelo de sellos | `lib/sellos.ts` | 4 módulos (origen, sostenibilidad, seguridad, accesibilidad), 4 niveles (listado, declarado, documentado, verificado), 16 criterios, evaluador puro, huella SHA-256, afirmaciones "sí / no afirma", reutilización de documentos entre módulos. |
| Seguridad territorial | `lib/seguridad.ts`, `/api/seguridad` | Lee en vivo el boletín semanal del SGC (volcán Nevado del Ruiz): nivel de alerta, fecha, ceniza. Caché 6 h; si falla, última lectura verificada rotulada con su fecha. Operación post-sismo por municipio desde el directorio y el índice de reactivación. |
| Página de sellos | `/confianza` | Línea base honesta (0 verificados), niveles, módulos, volcán en vivo, operación post-sismo, **simulador**, credenciales de ejemplo. |
| Credencial pública | `/verificar/[id]` | QR, huella, evidencia con vigencias, "lo que sí / no afirma", auditoría. Tres ejemplos (`DEMO-FINCA`, `DEMO-HOTEL`, `DEMO-AVENTURA`). |
| Itinerario | `/demo` | Cada ficha muestra su estado de sello ("Sin verificar" / "RNT declarado") y el aviso del volcán aparece solo en los días con actividades en el nevado o su parque. |
| Deck | slide "Sellos de confianza" | Resume la propuesta. |

## Cómo responde a los criterios de evaluación (100 pts)

- **Pertinencia (25):** los 3 módulos de la ficha + seguridad del destino + sellos para reactivar confianza.
- **Impacto (25):** sello visible dentro del itinerario del visitante; línea base y KPIs del piloto.
- **Innovación (20):** el nivel lo da la evidencia vigente, no una afirmación; huella verificable; reutilización de un documento en varios módulos.
- **Viabilidad (20):** prototipo funcionando; fuente real conectada (SGC); alcance del piloto ajustado a $15 M.
- **Sostenibilidad (10):** emisor tercero (aliado auditor), no Adisoft; criterios abiertos y versionables.

## Honestidad (límites del prototipo)

- Ningún prestador real está verificado. Línea base: 0 verificados; 1 de 99 negocios del directorio escribe un RNT (declarado, sin verificar).
- Los criterios son una **propuesta** a validar con el aliado auditor y las normas vigentes.
- Fuentes aún no conectadas (estado de vías, inspecciones estructurales, clima): hoja de ruta del piloto, no dato.
- No se ha confirmado una fuente abierta vigente del Registro Nacional de Turismo: no se promete verificación automática del RNT.
- El directorio de comercios proviene de esnaturalayudaracaldas.com; para la postulación hay que declarar la fuente y proponer un acuerdo de datos.
- "Costo cero" para los niveles 1–2 es un **objetivo de diseño**, no una cifra medida.
- Los avisos del volcán dependen del formato del boletín del SGC; si cambia, el lector cae a la última lectura verificada, rotulada con su fecha.

## Piloto propuesto (a ajustar con el aliado)

10 prestadores en 3 municipios: onboarding con el simulador, revisión documental, auditoría de muestreo en los de mayor nivel. Indicadores: % con evidencia, nivel alcanzado por módulo, tiempo y costo por verificación.
