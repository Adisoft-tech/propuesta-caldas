# Respuestas del formulario — TerritorioLAB Reto 3.3

Textos listos para pegar, con límites de caracteres verificados. Lo marcado **[POR COMPLETAR]** lo debe definir Adisoft.

Formulario: https://territoriolab.com.co/propuesta?reto=3.3 · Cierre: 9 nov 2026

## Paso 1 · La propuesta

**¿A qué reto responde su propuesta?** Reto 3.3. Plataforma de inteligencia territorial y sellos de confianza verificables

**Nombre de la propuesta** · 58/200 caracteres

Sellos de Confianza Verificables para el Turismo de Caldas

**Describa su propuesta en una frase** · 166/200 caracteres

Un sistema de sellos que se prueba con evidencia y auditorías de muestreo, más inteligencia territorial de seguridad, integrado al itinerario del visitante de Caldas.

**¿Qué parte del reto busca resolver su propuesta?** · 743/800 caracteres

Hoy un viajero no puede saber si un prestador de Caldas cumple lo que afirma sobre seguridad, origen o sostenibilidad, y tras el sismo del 10 de agosto esa duda puede frenar la demanda. Resolvemos las tres partes del reto: (1) sellos por niveles (listado, declarado, documentado, verificado) en cuatro módulos —origen, sostenibilidad, seguridad y accesibilidad— donde el nivel lo da la evidencia vigente, no una afirmación, para evitar greenwashing; (2) auditorías de muestreo compartidas entre módulos, para no encarecer al prestador; (3) un tablero de inteligencia territorial con fuentes citadas, como el boletín del Servicio Geológico Colombiano sobre el Nevado del Ruiz, que el demo muestra en los días del itinerario que tocan el nevado.

**Sector económico al que beneficia:** Turismo

**Otros sectores (opcional):** Comercio · Servicios · Tecnología y servicios digitales

**¿Dónde podría implementarse?** Manizales

## Paso 2 · A quién sirve

**¿A quién beneficia principalmente?** (varias) Empresas · Comerciantes · Emprendedores · Instituciones educativas / universidades · Entidades públicas

**¿Cuál es el principal resultado que espera generar?** Recuperación de mercados

**¿Cómo se podría comprobar ese resultado?** · 600/800 caracteres

Contra una línea base real que el demo ya calcula: hoy hay 0 prestadores con sello verificado; de 99 negocios del directorio del sismo, solo 1 escribe un número de RNT en su ficha, sin verificar. Se podría medir cuántos prestadores abren expediente, cuántos alcanzan el nivel documentado o verificado en cada módulo y cuánto cuesta y tarda cada verificación. La evidencia son las credenciales públicas (página con QR y huella SHA-256 que cambia si cambia la evidencia), la fecha y la fuente de cada aviso de seguridad, y el registro de la plataforma. Las metas se definen con el aliado implementador.

**¿Qué capacidades le harían falta para desarrollarla o implementarla?** (varias) Validación de mercado · Transferencia tecnológica · Diseño / prototipado · Financiación

## Paso 3 · En qué punto está

**¿Qué tiene de nuevo su propuesta frente a lo que ya existe?** · 662/800 caracteres

Los sellos suelen ser una afirmación o un trámite caro. Aquí el nivel lo determina la evidencia vigente de cada criterio, y cada sello publica lo que sí afirma (con documento, fecha y vencimiento) y lo que no afirma: es la salvaguarda contra el greenwashing. Cada credencial es verificable por cualquiera, con página pública, QR y huella SHA-256 que cambia si cambia la evidencia. Un mismo documento acredita criterios de varios módulos y la auditoría de campo es de muestreo, para bajar el costo. Además el sello vive dentro del itinerario del visitante, junto con avisos de seguridad con fuente citada, e incluye un módulo de accesibilidad para turismo silver.

**¿En qué punto está su propuesta actualmente?** Nivel 2. Prototipo o piloto

**Describa la solución y su estado actual** · 1338/1500 caracteres

Es una plataforma abierta de tres capas, construida sobre el demo existente de Caldas es Natural. (1) Sellos: cuatro módulos (origen, sostenibilidad, seguridad, accesibilidad), 16 criterios propuestos y cuatro niveles (listado, declarado, documentado, verificado) que se calculan solo con evidencia vigente; cada credencial tiene página pública con QR y huella SHA-256 y publica lo que afirma y lo que no. (2) Inteligencia territorial de seguridad: lectura en vivo del boletín semanal del Servicio Geológico Colombiano sobre el Nevado del Ruiz (hoy alerta Amarilla) y operación post-sismo por municipio, con datos del directorio Es natural ayudar a Caldas y un índice de reactivación. (3) Integración con el visitante: las fichas del itinerario (lugares, comercios y operadores) muestran el estado de su sello y el aviso de seguridad aparece en los días con actividades en el nevado. Estado: prototipo funcional con simulador de sello, tres credenciales de ejemplo (prestadores ficticios, rotulados como tales) y línea base real: ningún prestador está verificado hoy. Falta por construir el portal para que el prestador cargue evidencia y el panel del auditor, además de conectar fuentes de vías, inspecciones estructurales y clima. Los criterios son una propuesta que se valida con un aliado auditor antes de emitir cualquier sello real.

**¿Qué ha probado hasta ahora?** · 682/1000 caracteres

Pruebas técnicas internas: que el motor calcule el nivel de cada módulo solo con evidencia vigente (incluida la caída de nivel cuando una evidencia vence); que la huella SHA-256 cambie al modificar el expediente; que el simulador muestre qué falta para subir de nivel; que el boletín del SGC se lea en vivo y caiga a la última lectura rotulada con su fecha si la fuente no responde; y que el estado de sello y el aviso del volcán aparezcan en el itinerario. También se midió la línea base del universo de negocios analizado con datos reales: 99 negocios en el directorio del sismo, 66 de ellos en Manizales, Chinchiná y Villamaría, y solo 1 que escribe un número de RNT en su ficha.

**¿Qué resultados obtuvo?** · 668/1000 caracteres

Resultados técnicos, no de mercado: aún no hay prestadores reales ni viajeros que hayan usado el sistema. El motor distingue correctamente tres casos de ejemplo ficticios: uno con nivel verificado en origen y seguridad, uno con accesibilidad y seguridad verificadas, y uno cuya evidencia venció y por eso no obtiene sello. El boletín del SGC se leyó correctamente en vivo (alerta Amarilla, boletín del 3 de noviembre de 2026). Línea base real: 0 prestadores con sello verificado; 1 de 99 negocios del directorio con RNT declarado, sin verificar; 13 operadores de turismo en el universo de negocios analizado de 66 negocios. Esa línea base es la cifra que hay que mover.

**¿Dónde y con quién realizó las pruebas?** · 405/800 caracteres

Las pruebas fueron internas, hechas por el equipo de Adisoft en entorno local, con datos públicos reales (catálogo de Caldas es Natural, directorio Es natural ayudar a Caldas y boletín del Servicio Geológico Colombiano) y tres expedientes de ejemplo ficticios. Todavía no se ha probado con prestadores turísticos reales, con un auditor ni con visitantes. Esa validación en territorio es el siguiente paso.

**¿Qué aprendió de las pruebas?** · 628/800 caracteres

(1) La confianza debe poder bajar: la evidencia vence y el sello debe perder nivel cuando vence. (2) Declarar no es verificar: casi ningún negocio declara hoy su registro, así que el onboarding debe empezar en el nivel declarado y subir con documentos. (3) Los datos de seguridad deben mostrar siempre su fecha y su fuente, y nunca presentarse como actuales si no lo son. (4) No se encontró una fuente abierta vigente del Registro Nacional de Turismo, por lo que no se puede prometer verificación automática del RNT. (5) Los criterios necesitan validación con un auditor y con la normativa vigente antes de emitir sellos reales.

**¿Qué le hace falta para llevar la solución al siguiente nivel?** (varias) Validación técnica · Piloto en territorio afectado · Usuarios / empresas para validar · Aliados · Recursos financieros

**Describa el impacto potencial** · 719/1000 caracteres

Para los prestadores afectados por el sismo, una forma barata y creíble de demostrar sus estándares y recuperar la confianza del visitante: el 48,4 % de las empresas afectadas está fuera de servicio y el 50 % de los 170 alojamientos censados en Manizales reportó afectaciones (Confecámaras/COTELCO). Para el visitante, incluidos adultos mayores, decisiones con información verificable y avisos de seguridad con fuente. Para la Gobernación, una capa de inteligencia territorial y un modelo de sellos con emisor tercero, reutilizable en los 27 municipios y en otros sectores. El demo muestra cómo se vería y se verificaría un sello; falta validarlo con prestadores reales y medir el costo y el tiempo reales de verificar.

**¿Quiénes conforman actualmente el equipo?** · 93/800 caracteres

[POR COMPLETAR: nombres y roles del equipo de Adisoft. No se inventó ningún dato del equipo.]

**Evidencia (enlace, obligatorio)**

https://propuesta-caldas-rho.vercel.app

Rutas para el comité: `/` (demo: itinerario), `/confianza` (sellos, simulador y seguridad), `/verificar/DEMO-FINCA` (credencial de ejemplo), `/reactivacion` (índice de reactivación), `/presentacion` (láminas).

## Paso 4 · Acompañamiento

**¿Qué acompañamiento le gustaría recibir del Parque Futura y de las universidades regionales?** · 716/1000 caracteres

Tres cosas. (1) Validación técnica de los criterios de los sellos y su alineación con la normativa vigente, con grupos de investigación de las universidades. (2) Un auditor aliado que haga la revisión documental y la auditoría de muestreo en campo, y que actúe como emisor del sello: Adisoft opera la plataforma y no certifica, para evitar conflicto de interés. (3) Apoyo para validar en territorio: acceso a prestadores turísticos de Manizales, Chinchiná y Villamaría, acompañamiento a los prestadores para armar su expediente y orientación para estructurar un proyecto que gestione financiación. También agradeceríamos apoyo para formalizar un acuerdo de datos con la Gobernación sobre el catálogo y el directorio.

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
