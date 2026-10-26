# Borrador de postulación — TerritorioLAB · Reto 3.3

**Estado:** borrador para revisar. Todo lo marcado **[POR COMPLETAR]** o **[A CONFIRMAR]** lo debe
definir Adisoft: no se inventó ningún dato del proponente, del equipo ni de aliados.

- Cierre de postulaciones: **9 de noviembre de 2026** · Resultados: 13 nov · Plan con aliado: 16–20 nov · Prototipo: 23 nov – 23 dic.
- Formulario: https://territoriolab.com.co/propuesta?reto=3.3 (6 pasos; solo el paso 1 era visible al redactar este borrador — los pasos 2 a 6 no se pudieron leer, por eso las secciones de abajo siguen el contenido mínimo de los términos §5.2 y se pueden pegar donde corresponda).
- Contacto del reto: jortizrc@gobernaciondecaldas.gov.co

---

## PASO 1 · La propuesta (textos listos para pegar)

**¿A qué reto responde su propuesta?** → Reto 3.3 · Plataforma de inteligencia territorial y sellos de confianza verificables

**Nombre de la propuesta**
Sellos de Confianza Verificables para el Turismo de Caldas

**Describa su propuesta en una frase**
Un sistema de sellos que se prueba con evidencia y auditorías de muestreo, más inteligencia territorial de seguridad, integrado al itinerario del visitante de Caldas.

**¿Qué parte del reto busca resolver su propuesta?** (límite 800 caracteres)
Hoy un viajero no puede saber si un prestador de Caldas cumple lo que afirma sobre seguridad, origen o sostenibilidad, y tras el sismo del 10 de agosto esa duda puede frenar la demanda. Resolvemos las tres partes del reto: (1) sellos por niveles (listado, declarado, documentado, verificado) en cuatro módulos —origen, sostenibilidad, seguridad y accesibilidad— donde el nivel lo da la evidencia vigente, no una afirmación, para evitar greenwashing; (2) auditorías de muestreo compartidas entre módulos, para no encarecer al prestador; (3) un tablero de inteligencia territorial con fuentes citadas, como el boletín del Servicio Geológico Colombiano sobre el Nevado del Ruiz, visible dentro del itinerario.

**Sector económico al que beneficia:** Turismo
**Otros sectores (opcional):** Comercio · Servicios · Tecnología y servicios digitales
**¿Dónde podría implementarse?** Manizales (piloto en Manizales, Chinchiná y Villamaría)

---

## 1. Identificación del proponente

| Dato | Valor |
|---|---|
| Proponente | Adisoft **[A CONFIRMAR: razón social y NIT]** |
| Representante legal | **[POR COMPLETAR]** |
| Persona responsable de la postulación | **[POR COMPLETAR]** |
| Correo de contacto | hello@adisoftco.com |
| Equipo (integrantes y roles) | **[POR COMPLETAR]** |
| Modalidad | Persona jurídica **[A CONFIRMAR]** |

## 2. Reto seleccionado y necesidad

**Reto 3.3 — Plataforma de inteligencia territorial y sellos de confianza verificables** (Dimensión 3, Encadenamientos productivos y de valor).

La ficha plantea que la confianza en los destinos puede verse afectada cuando la información territorial sobre seguridad y sostenibilidad no está integrada ni tiene verificación técnica accesible; que los prestadores enfrentan costos altos para demostrar sus estándares; y que los sellos sin auditoría suficiente generan riesgo de greenwashing. La necesidad: consolidar información territorial confiable y mecanismos de verificación accesibles, sin costos desproporcionados.

Contexto citado: tras el sismo del 10 de agosto de 2026, el Censo Único Empresarial reportó 48,4 % de las empresas afectadas fuera de servicio y COTELCO estimó afectación en el 50 % de los 170 alojamientos censados en Manizales (fuentes en el Anexo A). El turismo no puede reactivarse sin que el visitante confíe en lo que reserva.

## 3. Descripción de la solución

Una plataforma abierta con tres capas:

**a) Sellos por evidencia.** Cuatro módulos —**origen, sostenibilidad, seguridad** (los de la ficha) y **accesibilidad** (turismo silver)— con 16 criterios propuestos. Cada módulo tiene cuatro niveles: *listado* (sin evidencia), *declarado* (el prestador lo afirma), *documentado* (documento vigente revisado) y *verificado* (auditoría de muestreo de un auditor aliado). El nivel **lo determina la evidencia vigente de cada criterio**; la evidencia vence y el sello baja cuando vence.

**b) Auditoría accesible.** Un mismo documento acredita criterios de varios módulos y se presenta una sola vez; la auditoría de campo es de muestreo y compartida entre módulos, no una por sello. Los niveles declarado y documentado se diseñan para costo cero para el prestador (revisión digital); el costo real se medirá en el piloto.

**c) Inteligencia territorial de seguridad.** Tablero con solo fuentes citadas: boletín semanal del Servicio Geológico Colombiano (volcán Nevado del Ruiz), operación post-sismo por municipio (directorio "Es natural ayudar a Caldas" e índice de reactivación). Las fuentes aún no conectadas (estado de vías, inspecciones estructurales, clima) entran durante el piloto y se publican como hoja de ruta, no como dato.

**Del lado del visitante:** el estado del sello aparece en cada ficha del itinerario y el aviso de seguridad aparece donde aplica (p. ej., actividades en el Nevado del Ruiz o su parque), lo que cierra el ciclo con el objetivo del reto: reactivar la confianza del mercado.

**Quién emite.** El sello lo emite un tercero (aliado auditor / institución); Adisoft opera la plataforma y no certifica, para evitar conflicto de interés.

## 4. Componente innovador

1. **El nivel lo da la evidencia, no la declaración.** Cada sello publica *lo que sí afirma* (con documento, fecha y vigencia) y *lo que no afirma*. No hay afirmaciones libres: es la salvaguarda contra el greenwashing.
2. **Credencial verificable por cualquiera:** página pública con QR y huella SHA-256 del expediente completo; cualquier alteración cambia la huella.
3. **Reutilización de evidencia entre módulos** para bajar el costo de verificar.
4. **Sello integrado al recorrido del visitante,** no a un directorio aparte: el itinerario muestra el estado de cada prestador y los avisos de seguridad que le aplican.
5. **Módulo de accesibilidad para turismo silver,** un segmento que el portafolio de sellos suele dejar por fuera.
6. **Honestidad de datos como diseño:** cada dato se marca verificado o estimado y no se muestra nada sin fuente.

## 5. Estado de desarrollo

Prototipo funcional (construido sobre el demo ya existente de Caldas es Natural):

| Pieza | Estado |
|---|---|
| Modelo de sellos (4 módulos, 4 niveles, 16 criterios, evaluador, huella SHA-256) | Funcionando |
| Simulador de sello para el prestador | Funcionando |
| Credenciales públicas con QR (3 ejemplos **ficticios**, rotulados "ejemplo") | Funcionando |
| Lectura en vivo del boletín semanal del SGC (Nevado del Ruiz) con caché y respaldo rotulado | Funcionando |
| Estado de sello y aviso del volcán dentro del itinerario | Funcionando |
| Operación post-sismo por municipio (directorio + índice de reactivación) | Funcionando |
| Portal de postulación y carga de evidencia por el prestador | **Por construir** (piloto) |
| Panel del auditor (revisión y firma) | **Por construir** (piloto) |
| Fuentes: vías, inspecciones estructurales, clima | **Por conectar** (piloto) |

Límites declarados: **ningún prestador real está verificado hoy** (línea base: 0). De los 99 negocios del directorio del sismo, 1 escribe un número de RNT en su ficha, sin verificar. Los criterios son una propuesta que se valida con el aliado auditor y la normativa vigente antes de emitir cualquier sello real.

**[POR COMPLETAR antes de enviar]:** enlace público del prototipo (hoy corre en entorno local; hay que desplegarlo) y capturas.

## 6. Aplicación en Caldas y beneficiarios

**Piloto:** Manizales, Chinchiná y Villamaría — los tres municipios con más negocios en el directorio del sismo.

| | Manizales | Chinchiná | Villamaría | Total |
|---|---|---|---|---|
| Negocios en el directorio | 43 | 13 | 10 | **66** |
| De ellos, operadores de turismo | 9 | 3 | 1 | **13** |

(66 de los 99 negocios del directorio; 62 de los 66 tienen un canal de contacto declarado.)

**Beneficiarios:** prestadores turísticos (alojamiento, operadores, gastronomía y experiencias) que obtienen una forma barata de demostrar sus estándares; **visitantes**, incluidos adultos mayores, que deciden con información verificable; y la **Gobernación**, que gana una capa de inteligencia territorial reutilizable para los 27 municipios.

**Escalamiento:** los criterios y el motor son independientes del territorio; el modelo se extiende por módulos y por municipio.

## 7. Resultados esperados y cómo verificarlos

Metas propuestas para el piloto (23 nov – 23 dic 2026), **a ajustar con el aliado implementador**:

| Indicador | Línea base | Meta propuesta | Medio de verificación |
|---|---|---|---|
| Prestadores del piloto con expediente abierto | 0 | 10 | Registro de la plataforma |
| Prestadores en nivel ≥ *declarado* en al menos un módulo | 0 | 8 | Credencial pública |
| Prestadores en nivel ≥ *documentado* en al menos un módulo | 0 | 5 | Credencial + revisión documental |
| Prestadores con auditoría de muestreo (nivel *verificado*) en al menos un módulo | 0 | 3 | Acta del auditor aliado |
| Costo promedio por verificación (documental y de campo) | sin medir | medido y publicado | Informe del piloto |
| Tiempo promedio de verificación | sin medir | medido y publicado | Informe del piloto |
| Aviso de seguridad con fuente y fecha en el itinerario | no existía | operativo en los 3 municipios | Demo público |

Entregables: plataforma de sellos operando con el piloto, criterios v1 validados con el aliado auditor, informe de costos y aprendizajes, y plan de escalamiento.

## 8. Requerimientos para la implementación

**Aliados** (los de la mesa son hipótesis, no compromisos): **[A CONFIRMAR]**
- *Aliado auditor / emisor del sello:* institución con capacidad de auditoría técnica (p. ej., universidades de la mesa) **[A CONFIRMAR con quién y bajo qué instrumento]**.
- *Gobernación / SDEI:* acuerdo de datos sobre el directorio "Es natural ayudar a Caldas" y el catálogo de Caldas es Natural, y vocería institucional del sello.
- *Fuentes de seguridad:* convenios o acceso a datos de vías e inspecciones estructurales.

**Distribución preliminar del apoyo de $15.000.000 COP** (ejecución por el aliado implementador, no en efectivo al proponente):

| Rubro | % | Monto |
|---|---|---|
| Revisión documental y auditorías de muestreo (aliado auditor) | 40 % | $6.000.000 |
| Ajuste, despliegue y operación de la plataforma | 30 % | $4.500.000 |
| Acompañamiento a prestadores (talleres de expediente) | 20 % | $3.000.000 |
| Medición, gestión y reporte | 10 % | $1.500.000 |

Es una propuesta de partida; el presupuesto detallado se estructura en el plan de implementación (16–20 nov). **[A CONFIRMAR: contrapartida de Adisoft — el prototipo ya construido — y su valoración.]**

## 9. Propiedad intelectual, datos y condiciones (términos §5.3)

- **Desarrollos previos de Adisoft:** el prototipo actual es de Adisoft; la postulación no transfiere derechos. Las condiciones de uso y titularidad se acuerdan en el instrumento de implementación. **[A CONFIRMAR: licencia propuesta para la Gobernación]**
- **Tecnología de terceros:** software de código abierto (Next.js, React, Tailwind, Framer Motion, `unpdf`, `qrcode`, entre otros).
- **Datos de terceros, todos públicos:** API REST pública de esnatural.caldas.gov.co; directorio público esnaturalayudaracaldas.com (tomado de su sitio, **requiere acuerdo de datos**); boletines públicos del Servicio Geológico Colombiano; cifras publicadas por Confecámaras/La FM, COTELCO/La Patria y otros medios (Anexo A).
- **Declaración de veracidad:** la información de esta postulación es veraz y se cuenta con las autorizaciones necesarias. **[Firma del representante legal]**

## 10. Riesgos y mitigación

| Riesgo | Mitigación |
|---|---|
| No hay aliado auditor confirmado | Es el primer pendiente: gestionarlo antes del 9 nov o, si no, declararlo en el plan del 16–20 nov |
| Los criterios no coinciden con la normativa vigente | Se validan con el aliado antes de emitir cualquier sello; el motor admite criterios versionables |
| Greenwashing o sellos sin respaldo | El sello solo afirma lo que tiene evidencia vigente; publica lo que no afirma; la evidencia vence |
| Conflicto de interés del operador | Adisoft no emite ni audita sellos; un tercero emite |
| Datos que cambian (formato del boletín del SGC, directorio) | Respaldo rotulado con fecha; acuerdo de datos; nunca se muestra como actual lo que no lo es |
| 30 días de ejecución | Alcance del piloto acotado a 10 prestadores y 3 municipios; el prototipo ya existe |
| Baja adopción por los prestadores | Niveles iniciales sin costo; simulador que muestra qué falta para subir de nivel |

## 11. Cronograma alineado con la convocatoria

| Fecha | Hito |
|---|---|
| Hasta 9 nov | Postulación enviada (con enlace público del prototipo) |
| 13 nov | Resultados |
| 16 – 20 nov | Articulación con el aliado implementador y plan de implementación |
| 23 nov – 23 dic | Piloto: portal del prestador, panel del auditor, onboarding de 10 prestadores, auditorías de muestreo, medición |
| Cierre del piloto | Informe de costos, tiempos y aprendizajes; plan de escalamiento |

## 12. Correspondencia con los criterios de evaluación (100 pts)

| Criterio | Pts | Cómo responde la propuesta |
|---|---|---|
| Pertinencia frente al reto | 25 | Cubre los tres módulos de la ficha (origen, sostenibilidad, seguridad) y las tres tensiones: información integrada, verificación accesible y antigreenwashing |
| Impacto potencial | 25 | Sello visible donde el visitante decide; línea base y metas medibles; apoyo directo a prestadores afectados por el sismo |
| Innovación y valor agregado | 20 | Nivel por evidencia, credencial con huella verificable, reutilización entre módulos, módulo de accesibilidad |
| Viabilidad técnica y de implementación | 20 | Prototipo funcionando, fuente real conectada, piloto acotado y riesgos con mitigación |
| Sostenibilidad y escalabilidad | 10 | Emisor tercero, criterios versionables, motor independiente del territorio, replicable a los 27 municipios |

---

## Anexo A · Fuentes citadas

- Términos de referencia TerritorioLAB y ficha del Reto 3.3: https://territoriolab.com.co/terminos-de-referencia-territoriolab.pdf · https://territoriolab.com.co/convocatoria/reto-3-3
- Censo Único Empresarial (Confecámaras / La FM): https://www.lafm.com.co/actualidad/empresas-afectadas-terremoto-colombia-2026-fuera-de-servicio-reportes-danos-graves-408365
- COTELCO Caldas / La Patria: https://www.lapatria.com/manizales/como-estan-los-hoteles-de-manizales-tras-el-terremoto-cotelco-entrega-balance-de
- Servicio Geológico Colombiano, boletines semanales del volcán Nevado del Ruiz: https://www2.sgc.gov.co/Noticias/Paginas/Boletines-semanales.aspx
- Directorio "Es natural ayudar a Caldas": https://esnaturalayudaracaldas.com/
- Catálogo Caldas es Natural: https://esnatural.caldas.gov.co/

## Anexo B · Pendientes antes de enviar (en orden de impacto)

1. **Aliado auditor:** conversar con al menos una institución y dejar una carta de intención o un correo de respaldo.
2. **Datos del proponente y del equipo** (sección 1) y firma de la declaración.
3. **Desplegar el prototipo** en una URL pública y agregar capturas.
4. **Acuerdo de datos** del directorio: pedir a la SDEI autorización o confirmar la fuente.
5. **Leer los pasos 2–6 del formulario** y mover cada sección al campo que corresponda (respetando límites de caracteres).
6. **Preguntas al contacto del reto** (jortizrc@gobernaciondecaldas.gov.co): quién emitiría el sello; si se puede construir sobre Caldas es Natural; si hay aliado de auditoría previsto; cómo se ejecuta el apoyo cuando parte del trabajo es de desarrollo.
7. Validar con el aliado la lista de criterios (`lib/sellos.ts`) y las metas del piloto.
