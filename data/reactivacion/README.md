# Datos del índice de reactivación

El índice (`lib/reactivacion.ts`, tablero en `/reactivacion`) ya funciona con
datos publicados y citados:

- **Directorio "Es natural ayudar a Caldas"** — 71 comercios afectados por
  municipio y sector (canal de venta activo, cierre declarado). Se lee de
  `lib/comercios-sismo.ts`.
- **Censo Único Empresarial (Confecámaras / Cámara de Comercio de Manizales por
  Caldas)** — 48,4 % de las empresas afectadas fuera de servicio (cifra
  departamental de agosto de 2026).
- **COTELCO Caldas** — Manizales: 4.500 de 7.100 camas habilitadas; 85 de 170
  establecimientos afectados (14-ago-2026).
- **Prensa regional** — reapertura por establecimiento (Fundadores 80 %, Cable
  Plaza 50 %, Parque Caldas cerrado).

Todas las fuentes con URL están en `HECHOS_VERIFICADOS` dentro de
`lib/reactivacion.ts`.

## Sobrescritura con datos municipales finos

Cuando la Cámara de Comercio o COTELCO publiquen el desglose **por municipio**,
se deja un CSV aquí y el índice de ese municipio pasa de "estimado" a
"verificado" automáticamente:

### `camara-comercio.csv` — reapertura del comercio por municipio
```
municipio,sector,negocios_afectados,negocios_reabiertos,empleos_base,empleos_actuales,perdida_estimada_cop,fecha_corte
```
Basta con `municipio`, `negocios_afectados`, `negocios_reabiertos`,
`fecha_corte`. Una fila por municipio (o por municipio y sector, se suman).

### `cotelco.csv` — capacidad hotelera por municipio
```
municipio,mes,ocupacion_pct,ocupacion_base_pct,fecha_corte
```
`ocupacion_pct` = % de capacidad operativa hoy; `ocupacion_base_pct` = base
pre-sismo (100 si es capacidad total). `mes` en formato `AAAA-MM`.

Reglas: primera fila = encabezados en minúscula, separador coma, UTF-8. El
`municipio` acepta tildes. Los CSV se releen cada minuto.
