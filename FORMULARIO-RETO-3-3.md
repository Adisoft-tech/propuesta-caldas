# Respuestas del formulario — TerritorioLAB Reto 3.3

Textos listos para pegar, con límites de caracteres verificados. Alineados con el demo publicado: https://propuesta-caldas-rho.vercel.app (producto "Ruta Confiable, por Adisoft"). Lo marcado **[POR COMPLETAR]** lo debe definir Adisoft.

Formulario: https://territoriolab.com.co/propuesta?reto=3.3 · Cierre: 9 nov 2026

## Paso 1 · La propuesta

**¿A qué reto responde su propuesta?** Reto 3.3. Plataforma de inteligencia territorial y sellos de confianza verificables

**Nombre de la propuesta** · 82/200 caracteres

Ruta Confiable: sellos verificables y seguridad del destino para viajar por Caldas

**Describa su propuesta en una frase** · 167/200 caracteres

Un planificador de viajes que muestra en cada itinerario el estado real del sello de cada prestador y avisos de seguridad con fuente, con un modo para adultos mayores.

**¿Qué parte del reto busca resolver su propuesta?** · 736/800 caracteres

Hoy un viajero no puede saber si un prestador de Caldas cumple lo que afirma sobre seguridad, origen o sostenibilidad, y tras el sismo del 10 de agosto esa duda puede frenar la demanda. Ruta Confiable resuelve las tres partes del reto dentro del itinerario del visitante: (1) sellos por niveles (listado, declarado, documentado, verificado) en cuatro módulos —origen, sostenibilidad, seguridad y accesibilidad— donde el nivel lo da la evidencia vigente, no una afirmación; (2) auditoría de muestreo compartida entre módulos, para no encarecer al prestador; (3) inteligencia territorial con fuentes citadas, como el boletín del Servicio Geológico Colombiano sobre el Nevado del Ruiz, que aparece en los días del plan que tocan el nevado.

**Sector económico al que beneficia:** Turismo

**Otros sectores (opcional):** Comercio · Servicios · Tecnología y servicios digitales

**¿Dónde podría implementarse?** Manizales

## Paso 2 · A quién sirve

**¿A quién beneficia principalmente?** (varias) Empresas · Comerciantes · Emprendedores · Instituciones educativas / universidades · Entidades públicas

**¿Cuál es el principal resultado que espera generar?** Recuperación de mercados

**¿Cómo se podría comprobar ese resultado?** · 608/800 caracteres

Contra una línea base real que el demo ya publica: hoy hay 0 prestadores con sello verificado; de 99 negocios del directorio del sismo, solo 1 escribe un número de RNT en su ficha, sin verificar. Se mediría cuántos prestadores abren expediente, cuántos alcanzan el nivel documentado o verificado en cada módulo y cuánto cuesta y tarda cada verificación. La evidencia son las credenciales públicas (página con QR y huella SHA-256 que cambia si cambia la evidencia), la fecha y la fuente de cada aviso de seguridad y el resumen de sellos de cada plan generado. Las metas se definen con el aliado implementador.

**¿Qué capacidades le harían falta para desarrollarla o implementarla?** (varias) Validación de mercado · Transferencia tecnológica · Diseño / prototipado · Financiación

## Paso 3 · En qué punto está

**¿Qué tiene de nuevo su propuesta frente a lo que ya existe?** · 671/800 caracteres

Los sellos suelen ser una afirmación o un trámite caro. Aquí el nivel lo determina la evidencia vigente de cada criterio y cada sello publica lo que sí afirma (con documento, fecha y vencimiento) y lo que no afirma, como salvaguarda contra el greenwashing. Cada credencial se verifica con página pública, QR y huella SHA-256. Un mismo documento acredita criterios de varios módulos y la auditoría de campo es de muestreo. Y el sello no vive en un directorio aparte: aparece en cada ficha del itinerario, junto con avisos de seguridad con fuente, el comercio local afectado por el sismo y un modo de turismo para adultos mayores que no promete accesibilidad que no existe.

**¿En qué punto está su propuesta actualmente?** Nivel 2. Prototipo o piloto

**Describa la solución y su estado actual** · 1356/1500 caracteres

Ruta Confiable (por Adisoft) es un planificador de viajes por Caldas que ya funciona en línea. El viajero responde unas preguntas sin registro y recibe un itinerario por día, editable (mover, quitar, cambiar un día, deshacer), con lugares, restaurantes, alojamiento y operadores locales afectados por el sismo. Sobre eso se montan las capas del reto. (1) Sellos: 4 módulos, 16 criterios propuestos y 4 niveles calculados solo con evidencia vigente. Cada ficha muestra el estado de sus cuatro módulos; cada plan, un resumen (“0 verificados, K con RNT declarado”) y una leyenda de niveles; hay credenciales públicas con QR y huella SHA-256 (tres ejemplos ficticios, rotulados) y un simulador. (2) Seguridad con fuente: lectura en vivo del boletín semanal del SGC sobre el Nevado del Ruiz (hoy alerta Amarilla, boletín del 3 de noviembre de 2026) y operación post-sismo por municipio con un índice de reactivación de cifras citadas. (3) Modo silver: ritmo pausado, movilidad, traslados cortos, texto grande, marcas por ficha y el panel “por qué este plan es apto” con “lo que no sabemos”. Incluye rutas temáticas, plan imprimible, calendario .ics, WhatsApp y ES/EN. Estado: prototipo funcional; ningún prestador está verificado. Faltan el portal de carga de evidencia, el panel del auditor, fuentes de vías, inspecciones y clima, y activar el envío de correo.

**¿Qué ha probado hasta ahora?** · 677/1000 caracteres

Pruebas técnicas internas: que el motor calcule el nivel de cada módulo solo con evidencia vigente (con caída de nivel cuando vence); que la huella SHA-256 cambie al modificar el expediente; que el simulador indique qué falta para subir; que el boletín del SGC se lea en vivo desde el sitio publicado y, si la fuente falla, caiga a la última lectura rotulada con su fecha; que el plan silver respete ritmo, movilidad y traslados; y que el estado de sello y el aviso del volcán aparezcan en el itinerario. También se midió la línea base con datos reales: 99 negocios en el directorio del sismo, 20 operadores de turismo y 1 solo negocio que escribe un número de RNT en su ficha.

**¿Qué resultados obtuvo?** · 703/1000 caracteres

Resultados técnicos, no de mercado: aún no hay prestadores reales ni viajeros que hayan usado el sistema. El motor distingue tres casos de ejemplo ficticios: uno verificado en origen y seguridad, uno con accesibilidad y seguridad verificadas y uno cuya evidencia venció y por eso no obtiene sello. El boletín del SGC se lee correctamente en vivo en el sitio publicado. El plan silver devolvió itinerarios de fichas de dificultad “Fácil” con traslados cortos entre municipios cercanos. Línea base real: 0 prestadores con sello verificado, 1 de 99 negocios con RNT declarado sin verificar y 0 de las 841 fichas del catálogo que mencionen accesibilidad física. Esa línea base es la cifra que hay que mover.

**¿Dónde y con quién realizó las pruebas?** · 470/800 caracteres

Las pruebas fueron internas, hechas por el equipo de Adisoft en entorno local y en el sitio publicado (https://propuesta-caldas-rho.vercel.app), con datos públicos reales (catálogo de Caldas es Natural, directorio Es natural ayudar a Caldas, boletín del Servicio Geológico Colombiano) y tres expedientes de ejemplo ficticios. Todavía no se ha probado con prestadores turísticos reales, con un auditor ni con visitantes. Esa validación en territorio es el siguiente paso.

**¿Qué aprendió de las pruebas?** · 675/800 caracteres

(1) La confianza debe poder bajar: la evidencia vence y el sello pierde nivel. (2) Declarar no es verificar: casi ningún negocio declara hoy su registro, así que el onboarding debe empezar en “declarado” y subir con documentos. (3) Los avisos de seguridad deben mostrar siempre fuente y fecha. (4) No hay una fuente abierta vigente del Registro Nacional de Turismo: no se puede prometer verificación automática del RNT. (5) Ninguna de las 841 fichas del catálogo menciona accesibilidad física, así que el modo silver no puede prometerla: prioriza lo declarado cuando exista y avisa lo que no sabe. (6) Los criterios necesitan validación con un auditor y la normativa vigente.

**¿Qué le hace falta para llevar la solución al siguiente nivel?** (varias) Validación técnica · Piloto en territorio afectado · Usuarios / empresas para validar · Aliados · Recursos financieros

**Describa el impacto potencial** · 731/1000 caracteres

Para los prestadores afectados por el sismo, una forma barata y creíble de demostrar sus estándares y recuperar la confianza del visitante: el 48,4 % de las empresas afectadas está fuera de servicio (Censo Único Empresarial, Confecámaras) y el 50 % de 170 alojamientos censados presentó afectaciones (COTELCO Caldas). Para el visitante, incluidos adultos mayores, decisiones con información verificable y avisos de seguridad con fuente. Para la Gobernación, una capa de inteligencia territorial y un modelo de sellos con emisor tercero, reutilizable en los 27 municipios y en otros sectores. El demo muestra cómo se ve y se verifica un sello; falta validarlo con prestadores reales y medir el costo y el tiempo reales de verificar.

**¿Quiénes conforman actualmente el equipo?** · 93/800 caracteres

[POR COMPLETAR: nombres y roles del equipo de Adisoft. No se inventó ningún dato del equipo.]

**Evidencia (enlace, obligatorio)**

https://propuesta-caldas-rho.vercel.app

Para el comité (el enlace principal abre el demo): `/` (planificador de viajes), `/confianza` (sellos, simulador y seguridad), `/verificar/DEMO-FINCA` (credencial de ejemplo, prestador ficticio), `/reactivacion` (índice de reactivación), `/creditos` (fuentes y créditos de fotos), `/presentacion` (láminas).

## Paso 4 · Acompañamiento

**¿Qué acompañamiento le gustaría recibir del Parque Futura y de las universidades regionales?** · 752/1000 caracteres

Tres cosas. (1) Validación técnica de los criterios de los sellos y su alineación con la normativa vigente, con grupos de investigación de las universidades, incluido el criterio de accesibilidad para turismo silver. (2) Un auditor aliado que haga la revisión documental y la auditoría de muestreo en campo y actúe como emisor del sello: Adisoft opera la plataforma y no certifica, para evitar conflicto de interés. (3) Apoyo para validar en territorio: acceso a prestadores turísticos de Manizales, Chinchiná y Villamaría, acompañamiento para armar su expediente y orientación para estructurar un proyecto que gestione financiación. También agradeceríamos apoyo para formalizar un acuerdo de datos con la Gobernación sobre el catálogo y el directorio.

**¿Estaría dispuesto(a) a que su propuesta sea desarrollada de manera colaborativa con actores del ecosistema?** Sí

**¿Estaría dispuesto(a) a participar en procesos posteriores de validación, fortalecimiento o estructuración?** Sí

**¿Estaría dispuesto(a) a explorar la formulación de un proyecto para gestionar financiación?** Sí [A CONFIRMAR: o «Me interesa, pero quisiera recibir orientación»]

## Paso 5 · Quién la presenta

- **¿Cómo presenta la propuesta?** A nombre de una organización (persona jurídica) **[A CONFIRMAR]**
- **Nombre completo / Celular:** **[POR COMPLETAR]**
- **¿Qué describe mejor lo que hace?** Empresa constituida
- **Municipio donde reside u opera:** **[POR COMPLETAR]**
- **Correo:** hello@adisoftco.com (correo oficial de Adisoft; cámbielo si prefiere uno personal)
- **Razón social, NIT y nombre del representante legal:** **[POR COMPLETAR]**

## Paso 6 · Autorizaciones

Casillas que debe leer y marcar usted: declaración sobre la propuesta (propiedad intelectual sin cesión), nota de confidencialidad (no incluir secretos empresariales), representación legal, mayoría de edad, tratamiento de datos (Ley 1581 de 2012) y autorización de contacto posterior.
