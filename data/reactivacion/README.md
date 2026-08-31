# Datos del índice de reactivación

El índice (`lib/reactivacion.ts`, tablero en `/reactivacion`) se calcula con lo
que haya disponible y **reporta su cobertura**. Hoy funciona sobre el directorio
público "Es natural ayudar a Caldas" (71 comercios). Cada entidad conecta su
dato dejando **un CSV con el nombre exacto** en esta carpeta — sin tocar código.

| Archivo | Entidad | Actualiza |
|---|---|---|
| `camara-comercio.csv` | Cámara de Comercio de Manizales por Caldas | Semanal / quincenal |
| `cotelco.csv` | COTELCO Caldas | Mensual |
| `hacienda.csv` | Secretarías de Hacienda municipales | Mensual / bimestral |
| `turismo-encuesta.csv` | Secretaría de Turismo de Caldas | Continuo (encuesta al prestador) |
| `plataforma.csv` | Adisoft — provisional hasta conectar la analítica de `/demo` | Continuo |

Reglas: primera fila = encabezados (en minúscula), separador coma, UTF-8. El
`municipio` se puede escribir con o sin tildes. Montos en pesos, sin puntos de
miles obligatorios. Fechas `AAAA-MM-DD` (o `AAAA-MM` para meses/periodos).

---

## `camara-comercio.csv`
Una fila por municipio y sector.
```
municipio,sector,negocios_afectados,negocios_reabiertos,empleos_base,empleos_actuales,perdida_estimada_cop,fecha_corte
```
- `sector`: Gastronomía | Alojamiento | Comercio | Artesanías | Servicios | Otro
- `negocios_reabiertos` ⊆ `negocios_afectados`
- `empleos_base` = empleo formal del sector antes del 10-ago; `empleos_actuales` = hoy
- `perdida_estimada_cop` = pérdida acumulada declarada en el censo

## `cotelco.csv`
Una fila por municipio y mes.
```
municipio,mes,ocupacion_pct,ocupacion_base_pct,fecha_corte
```
- `mes`: `AAAA-MM`
- `ocupacion_pct` = ocupación del mes; `ocupacion_base_pct` = promedio histórico del mismo mes

## `hacienda.csv`
Una fila por municipio y periodo.
```
municipio,periodo,recaudo_ica_cop,recaudo_base_cop,fecha_corte
```
- `periodo`: `AAAA-MM` o `AAAA-TN` (trimestre)
- `recaudo_base_cop` = recaudo del mismo periodo del año anterior (o proyección pre-sismo)

## `turismo-encuesta.csv`
Una fila por prestador encuestado.
```
negocio,municipio,sector,estado_operacion,dias_operacion,dias_base,necesidad,fecha
```
- `estado_operacion`: `cerrado` | `parcial` | `reabierto`
- `dias_operacion` / `dias_base` = días de operación por semana, hoy vs. antes
- `necesidad`: texto corto (capital, inventario, reparación locativa, equipos…)

## `plataforma.csv` (provisional)
Una fila por municipio y periodo. Se reemplaza cuando la analítica de `/demo`
alimente el índice directamente.
```
municipio,itinerarios,planes_compartidos,clics_ficha,periodo
```
