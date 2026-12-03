/* ============================================================================
 * PORTAL DEL PRESTADOR — todos los textos de la interfaz (TER-36)
 * ----------------------------------------------------------------------------
 * Un solo archivo para revisar el español del portal de una vez. Reglas de estilo:
 *  - Frases cortas, voz activa, sin jerga ("tema", "código de 6 números",
 *    "documento que lo prueba", "lo que te falta").
 *  - Nada que diga o sugiera que el negocio está "verificado" ni que subir un
 *    documento da un sello: el portal solo reúne evidencia y muestra el avance.
 *  - Sin datos inventados: los nombres de documentos salen de lib/sellos.ts (mismo
 *    significado, redactados más simple).
 *
 * Sin dependencias de React ni de `@/`: también lo importan las pruebas con
 * `node --test` (por eso los imports llevan extensión .ts).
 * ==========================================================================*/

import type { DocId, Nivel } from '../sellos.ts'

/** Correo oficial de Adisoft para materiales externos. */
export const CONTACTO_CORREO = 'hello@adisoftco.com'

/* ------------------------------------------------------------------- ayuda */
/* Si existe NEXT_PUBLIC_SOPORTE_WHATSAPP (solo dígitos con indicativo, p. ej.
   573001234567) el botón "¿Necesitas ayuda?" abre WhatsApp con un texto prellenado
   y SIN datos personales. Si no existe (o no son solo dígitos), abre el correo. */
export const AYUDA = {
  boton: '¿Necesitas ayuda?',
  botonWhatsapp: '¿Necesitas ayuda? Se abre WhatsApp en otra pestaña',
  botonCorreo: '¿Necesitas ayuda? Se abre tu correo',
  textoWhatsapp: 'Hola, necesito ayuda con el portal del prestador de Ruta Confiable.',
  asuntoCorreo: 'Ayuda con el portal del prestador',
  cuerpoCorreo: 'Hola, necesito ayuda con el portal del prestador de Ruta Confiable.\n\nMi duda es:\n',
}

/* ----------------------------------------------------------------- estructura */
export const MARCA_PORTAL = {
  nombre: 'Portal del prestador',
  inicio: 'Ir al inicio del portal',
  pie: {
    ayuda: 'Ayuda en palabras simples',
    privacidad: 'Privacidad (borrador)',
    por: 'Ruta Confiable, por Adisoft',
    entraste: (correo: string) => `Entraste como ${correo}`,
    salir: 'Salir',
    saliendo: 'Saliendo…',
  },
}

export const PASOS = ['Entrar', 'Tu negocio', 'Temas', 'Documentos'] as const
export const textoPaso = (n: number, total: number, nombre: string) => `Paso ${n} de ${total}: ${nombre}`

/* ------------------------------------------------------------------- comunes */
export const COMUN = {
  volver: 'Volver',
  volverAvance: 'Volver a tu avance',
  seguir: 'Seguir',
  guardando: 'Guardando…',
  cargando: 'Cargando…',
  borrador: 'Guardamos lo que escribes en este celular.',
  opcional: '(opcional)',
  obligatorio: 'Obligatorio',
  si: 'Sí',
  no: 'No',
}

export const ERRORES = {
  interno: 'Algo no salió bien de nuestro lado. Intenta de nuevo en un momento.',
  sinConexion: 'No pudimos conectar. Revisa tu internet e intenta de nuevo.',
  sinSesion: 'Tu sesión se cerró. Entra de nuevo para seguir.',
  formaInvalida: 'Revisa lo que escribiste e intenta de nuevo.',
}

/* -------------------------------------------------------------------- inicio */
export const INICIO = {
  titulo: 'Portal del prestador',
  subtitulo: 'Reúne en un solo lugar los documentos de tu negocio turístico.',
  frases: [
    { t: 'Registra tu negocio', d: 'Búscalo en el directorio o créalo desde cero.' },
    { t: 'Sube tus documentos', d: 'Con su fecha de vigencia, desde tu celular.' },
    { t: 'Mira lo que te falta', d: 'Te mostramos tu avance, paso a paso.' },
  ],
  aviso: 'Este portal no entrega sellos. Aquí reúnes tus documentos y ves tu avance.',
  entrar: 'Entrar o registrarme',
  continuar: 'Seguir donde me quedé',
  ayuda: 'Ayuda en palabras simples',
  apagado: {
    titulo: 'El portal estará disponible pronto',
    texto: 'Estamos preparando este espacio para los negocios turísticos de Caldas. Todavía no puedes registrarte.',
    contacto: 'Si tienes preguntas o quieres que te avisemos, escríbenos.',
    escribir: `Escribir a ${CONTACTO_CORREO}`,
  },
}

/* -------------------------------------------------------------------- entrar */
export const ENTRAR = {
  tituloCorreo: '¿Cuál es tu correo?',
  ayudaCorreo: 'Te enviamos un código de 6 números a este correo. No necesitas contraseña.',
  labelCorreo: 'Tu correo',
  placeholderCorreo: 'nombre@correo.com',
  enviarCodigo: 'Enviarme el código',
  enviando: 'Enviando…',
  tituloCodigo: 'Escribe el código',
  ayudaCodigo: (correo: string) =>
    `Te enviamos un código de 6 números a ${correo}. Puede tardar un minuto. Mira también en el correo no deseado.`,
  labelCodigo: 'Código de 6 números',
  entrar: 'Entrar',
  entrando: 'Entrando…',
  reenviar: 'No me llegó: enviar otro código',
  reenviado: 'Listo, enviamos un código nuevo.',
  cambiarCorreo: 'Cambiar de correo',
  pruebaTitulo: 'Modo de prueba: no se envía ningún correo.',
  pruebaCodigo: 'Tu código de prueba es:',
  errorCorreoVacio: 'Escribe tu correo.',
  errorCorreo: 'Revisa tu correo. Debe parecerse a nombre@correo.com.',
  errorCodigoVacio: 'Escribe el código de 6 números.',
  errorCodigo: 'El código tiene 6 números. Revisa que no falte ninguno.',
}

/* ------------------------------------------------------------- consentimiento */
export const CONSENTIMIENTO = {
  titulo: 'Antes de seguir, lee esto',
  intro: 'Vamos a guardar datos de tu negocio. Esto es lo que hacemos con ellos.',
  bloques: [
    {
      t: 'Qué datos te pedimos',
      items: [
        'Tu correo, para que puedas entrar.',
        'El nombre, el tipo y el municipio de tu negocio, y un WhatsApp o teléfono.',
        'Si lo tienes, el número de tu RNT.',
        'Los documentos que subas, con sus fechas.',
        'Lo que declares sobre tu negocio.',
      ],
    },
    {
      t: 'Para qué los usamos',
      items: [
        'Para armar tu expediente y mostrarte qué documentos tienes y cuáles te faltan.',
        'Para que el equipo pueda revisar tus documentos.',
        'Para confirmar contigo, por el contacto del directorio, que el negocio es tuyo.',
      ],
    },
    {
      t: 'Quién los ve',
      items: [
        'Tú, y las personas del equipo que revisan los documentos.',
        'Este portal no publica tus datos ni tus documentos.',
      ],
    },
    {
      t: 'Puedes pedir que los borremos',
      items: [`Escríbenos a ${CONTACTO_CORREO} y pide que borremos tus datos.`],
    },
  ],
  borrador: 'Este texto es un borrador. Está pendiente de revisión jurídica.',
  enlacePrivacidad: 'Lee la política de privacidad completa (borrador)',
  casilla: 'Leí esto y estoy de acuerdo con que guarden mis datos como se explica arriba.',
  boton: 'Aceptar y seguir',
  error: 'Marca la casilla para poder seguir.',
}

/* --------------------------------------------------------------------- ficha */
export const FICHA = {
  tituloBuscar: 'Busca tu negocio',
  ayudaBuscar: 'Puede que tu negocio ya esté en el directorio “Es natural ayudar a Caldas”. Búscalo por su nombre.',
  labelBuscar: 'Nombre de tu negocio',
  labelMunicipioBuscar: 'Municipio',
  todosMunicipios: 'Todos los municipios',
  buscar: 'Buscar',
  buscando: 'Buscando…',
  errorBuscar: 'Escribe el nombre de tu negocio o elige un municipio.',
  sinResultados: 'No encontramos ese negocio. Prueba con otra parte del nombre, o crea tu negocio desde cero.',
  resultados: (n: number) => (n === 1 ? 'Encontramos 1 negocio.' : `Encontramos ${n} negocios.`),
  esMio: 'Este es mi negocio',
  yaReclamado: 'Otra persona ya reclamó este negocio. Si crees que es un error, escríbenos.',
  noEncuentro: 'No lo encuentro: crear mi negocio desde cero',
  reclamoTitulo: 'Tu negocio quedará “por confirmar”',
  reclamoTexto:
    'Reclamar no te da ningún sello. Confirmaremos contigo, por el contacto del directorio, que el negocio es tuyo.',
  cambiarNegocio: 'Buscar otro negocio',
  vinculado: (nombre: string) => `Negocio del directorio: ${nombre}`,
  tituloDatos: 'Datos de tu negocio',
  tituloEditar: 'Tu negocio',
  ayudaDatos: 'Escribe lo básico. Lo podrás cambiar después.',
  labelNombre: 'Nombre del negocio',
  labelTipo: 'Tipo de negocio',
  hintTipo: 'Por ejemplo: finca cafetera, hotel, agencia de viajes, restaurante.',
  labelMunicipio: 'Municipio',
  elegirMunicipio: 'Elige tu municipio',
  labelContacto: 'WhatsApp o teléfono',
  hintContacto: 'Un número donde te podamos contactar.',
  labelRnt: 'Número de RNT',
  hintRnt: 'Si tienes el Registro Nacional de Turismo, escribe el número. Si no lo tienes, déjalo vacío.',
  guardar: 'Guardar y seguir',
  errores: {
    nombre: 'Escribe el nombre de tu negocio.',
    nombreLargo: 'El nombre es muy largo. Usa 120 letras o menos.',
    tipo: 'Escribe qué tipo de negocio es.',
    tipoLargo: 'Ese texto es muy largo. Usa 80 letras o menos.',
    municipio: 'Elige el municipio de tu negocio.',
    contacto: 'Revisa el número. Usa solo números, y si quieres el signo + o espacios.',
    rnt: 'Revisa el número de RNT. Usa solo letras y números, sin espacios.',
    comercio: 'No pudimos usar ese negocio del directorio. Búscalo de nuevo.',
  },
  vinculo: {
    'sin-vincular': 'Creaste este negocio desde cero. No está vinculado al directorio.',
    'por-confirmar': 'Por confirmar: reclamaste este negocio del directorio. Falta confirmarlo contigo. Esto no es un sello.',
    confirmado: 'Confirmado: este negocio del directorio es tuyo. Esto no es un sello.',
  } as const,
}

/* ------------------------------------------------------------------- módulos */
export const TEMAS = {
  titulo: '¿Sobre qué temas quieres mostrar documentos?',
  ayuda: 'Elige uno o más. Puedes cambiarlo después. Te recomendamos empezar por uno.',
  recomendado: 'Empieza por aquí',
  recomendadoPorque: 'Pide datos básicos de tu negocio. Es un buen primer paso.',
  cosas: (n: number) => (n === 1 ? '1 cosa por mostrar' : `${n} cosas por mostrar`),
  boton: 'Guardar y ver mi avance',
  error: 'Elige al menos un tema para seguir.',
  errorTema: 'Ese tema no existe. Recarga la página e intenta de nuevo.',
  leyenda: 'Temas',
}

/* ---------------------------------------------------------------- expediente */
export const NIVEL_PORTAL: Record<Nivel, { nombre: string; descripcion: string }> = {
  0: { nombre: 'Sin evidencia revisada', descripcion: 'Estás en el directorio. Aún no hay documentos revisados.' },
  1: { nombre: 'Declarado', descripcion: 'Tú dices que cumples. Es una afirmación, no una revisión.' },
  2: { nombre: 'Documentado', descripcion: 'Cada cosa tiene un documento al día y revisado.' },
  3: { nombre: 'Con auditoría de campo', descripcion: 'Además, un auditor validó tu expediente en tu negocio.' },
}

export const AVANCE = {
  titulo: 'Tu avance',
  sub: (nombre: string) => `Negocio: ${nombre}`,
  nivel: (n: Nivel) => `Nivel ${n} de 3`,
  proyectadoTitulo: 'Así quedarías si aceptan lo que subiste',
  proyectadoNota: 'Es una estimación para orientarte. No es un sello.',
  nivelGlobalNota: 'Es el nivel más bajo entre tus temas.',
  confirmadoTitulo: 'Lo que ya aceptamos',
  confirmadoNota: 'Cuenta solo lo que ya fue revisado y aceptado.',
  porVencerTitulo: 'Documentos que vencen pronto',
  porVencerSub: 'Estos documentos vencen en 30 días o menos, o ya vencieron. Sube uno nuevo a tiempo.',
  verDocumento: 'Ver y subir uno nuevo',
  faltaTitulo: 'Lo que te falta',
  faltaSub: (n: Nivel) => `Para llegar al nivel ${n}:`,
  faltaNada: 'En estos temas no te falta nada para el siguiente nivel.',
  faltaAuditoria:
    'El siguiente nivel lo da una auditoría de campo de un auditor aliado. No se pide desde este portal.',
  faltaTema: (tema: string) => `En ${tema}`,
  necesario: 'Necesario para subir de nivel',
  temasTitulo: 'Tus temas',
  avanceTema: (hechos: number, total: number) => `${hechos} de ${total} con documento`,
  nivelTema: (n: Nivel) => `Estimado: nivel ${n} de 3`,
  verDocumentos: 'Ver todos mis documentos',
  cambiarTemas: 'Cambiar mis temas',
  editarNegocio: 'Cambiar los datos de mi negocio',
  sinTemas: 'Aún no elegiste temas.',
  explicaNiveles:
    'Subir un documento no da un sello. Cuando una persona del equipo lo revisa y lo acepta, cuenta para tu nivel.',
}

/* ----------------------------------------------------------------- estados */
export const ESTADO = {
  'sin-evidencia': 'Sin documento',
  declarado: 'Lo declaraste',
  'en-revision': 'En revisión',
  aceptado: 'Aceptado',
  rechazado: 'Rechazado',
  vencido: 'Vencido',
  reemplazado: 'Reemplazado',
} as const

export const rechazadoCon = (motivo: string | null) => (motivo ? `Rechazado: ${motivo}` : 'Rechazado')
export const porVencerEn = (dias: number) =>
  dias <= 0 ? 'Vence hoy' : dias === 1 ? 'Por vencer en 1 día' : `Por vencer en ${dias} días`
export const venceElTexto = (fecha: string) => `Vence el ${fecha}`
export const noVenceTexto = 'No vence'

/* ----------------------------------------------------------------- criterios */
/** Lo que pide cada criterio, en palabras simples (la lista completa de lib/sellos.ts). */
export const CRITERIO_CORTO: Record<string, string> = {
  'or-legal': 'Existencia legal y registro al día',
  'or-ubic': 'Ubicación que se puede comprobar',
  'or-prov': 'Proveedores de la zona',
  'or-traz': 'Origen de tu producto',
  'so-resid': 'Plan de manejo de residuos',
  'so-agua': 'Medición de agua y energía',
  'so-soc': 'Empleo local y condiciones de trabajo',
  'so-bio': 'Permiso ambiental (si aplica)',
  'se-emerg': 'Plan de emergencia',
  'se-estr': 'Revisión de la estructura tras el sismo',
  'se-pa': 'Personal con primeros auxilios',
  'se-seg': 'Seguro de responsabilidad civil',
  'ac-acc': 'Entrada sin escaleras o con rampa',
  'ac-bano': 'Baños adaptados',
  'ac-ruta': 'Recorridos con descansos',
  'ac-salud': 'Atención a adultos mayores',
}

export const CRITERIO_PIDE: Record<string, string> = {
  'or-legal': 'Mostrar que tu negocio existe legalmente y que su registro está al día.',
  'or-ubic': 'Mostrar que se puede comprobar dónde queda tu negocio.',
  'or-prov': 'Mostrar que le compras a proveedores de la zona y quiénes son.',
  'or-traz': 'Mostrar de dónde viene el producto que te distingue.',
  'so-resid': 'Mostrar que tienes un plan para manejar la basura y los residuos de tu negocio.',
  'so-agua': 'Mostrar que mides cuánta agua y energía gastas.',
  'so-soc': 'Mostrar que das empleo a personas de la zona y cómo trabajan.',
  'so-bio': 'Mostrar que tienes el permiso ambiental que te toca, si trabajas en un área natural.',
  'se-emerg': 'Mostrar que tienes un plan de qué hacer en una emergencia y cómo sacar a las personas del lugar.',
  'se-estr': 'Mostrar que alguien revisó la estructura de tu lugar después del sismo.',
  'se-pa': 'Mostrar que tu personal sabe dar primeros auxilios.',
  'se-seg': 'Mostrar que tienes un seguro de responsabilidad civil.',
  'ac-acc': 'Mostrar que una persona mayor o con dificultad para caminar puede entrar sin escaleras, o con rampa o ascensor.',
  'ac-bano': 'Mostrar que tienes baños adaptados.',
  'ac-ruta': 'Mostrar que ofreces recorridos con pausas y lugares para descansar.',
  'ac-salud': 'Mostrar que sabes cómo atender a adultos mayores y dónde queda el centro de salud más cercano.',
}

/** Nombre de cada documento, en palabras simples (mismo significado que DOCS de lib/sellos.ts). */
export const DOC_NOMBRE: Record<DocId, string> = {
  rnt: 'Registro Nacional de Turismo (RNT) vigente',
  camara: 'Registro mercantil o certificado de existencia legal',
  geo: 'Fotos de tu negocio con la ubicación del celular activada',
  proveedores: 'Lista de proveedores de la zona, con sus facturas',
  trazabilidad: 'Registro de dónde viene tu producto',
  residuos: 'Plan de manejo de residuos',
  'agua-energia': 'Registro del gasto de agua y energía, y cómo ahorras',
  laboral: 'Soporte de empleo local y condiciones de trabajo',
  ambiental: 'Permiso o concepto ambiental (si trabajas en un área natural)',
  emergencia: 'Plan de emergencia y evacuación',
  estructural: 'Concepto de la revisión de la estructura después del sismo',
  'primeros-auxilios': 'Certificado de primeros auxilios del personal',
  poliza: 'Póliza de responsabilidad civil',
  acceso: 'Prueba de entrada sin escaleras, o con rampa o ascensor',
  banos: 'Prueba de baños adaptados',
  'ruta-pausada': 'Descripción de recorridos con pausas para descansar',
  salud: 'Protocolo para atender adultos mayores y centro de salud cercano',
}

export const DOC_CONSEJO: Partial<Record<DocId, string>> = {
  geo: 'Antes de tomar la foto, activa la ubicación (GPS) del celular.',
}

export const DOC_REFERENCIA: Partial<Record<DocId, string>> = {
  rnt: 'Número de tu RNT',
}

export const CRITERIO = {
  volver: 'Volver a tu avance',
  volverAvance: 'Volver a tu avance',
  quePide: 'Qué se pide',
  estadoTitulo: 'Cómo vas',
  documentoTitulo: 'Documento que lo prueba',
  documentoAyuda: (n: number) =>
    n === 1 ? 'Para esto sirve este documento:' : 'Sirve cualquiera de estos documentos. Elige el que tengas:',
  adelantas: 'Con este documento adelantas también:',
  subirTitulo: 'Sube tu documento',
  subirNuevo: 'Subir uno nuevo',
  declararTitulo: 'Si todavía no tienes el documento',
  declararTexto:
    'Puedes declarar que cumples. Declarar no es un documento: es solo tu palabra, y no cuenta como evidencia revisada.',
  declarar: 'Declaro que cumplo',
  declarando: 'Guardando…',
  quitarDeclaracion: 'Quitar mi declaración',
  declaradoOk: 'Quedó marcado como declarado.',
  declaracionQuitada: 'Quitamos tu declaración.',
  historialTitulo: 'Historial de documentos',
  historialVacio: 'Todavía no subiste ningún documento para esto.',
  version: (n: number) => `Versión ${n}`,
  subidoEl: (f: string) => `Subido el ${f}`,
  emitidoEl: (f: string) => `Emitido el ${f}`,
  motivo: (m: string) => `Motivo del rechazo: ${m}`,
  verArchivo: 'Ver archivo',
  verArchivoDe: (nombre: string) => `Ver archivo ${nombre}`,
  actual: 'Es el que cuenta ahora',
  reemplazadoNota: 'Lo reemplazó una versión más nueva.',
  rechazadoAviso: 'Este documento fue rechazado. Sube uno nuevo: el anterior se queda en tu historial.',
  vencidoAviso: 'Este documento ya venció. Sube uno nuevo: el anterior se queda en tu historial.',
  noExiste: 'No encontramos ese tema en tu avance.',
}

/* --------------------------------------------------------------------- subir */
export const SUBIR = {
  eligeTipo: '¿Cuál documento tienes?',
  paso1: '1. Elige el archivo',
  tomarFoto: 'Tomar una foto',
  elegirArchivo: 'Elegir una foto o un PDF',
  cambiarArchivo: 'Elegir otro archivo',
  ayudaTipos: 'Sirve una foto (JPG, PNG o WebP) o un PDF. Un PDF puede pesar hasta 4 MB. Las fotos las hacemos más livianas por ti.',
  preparando: 'Preparando tu foto…',
  archivoListo: (nombre: string, peso: string) => `Archivo listo: ${nombre} (${peso})`,
  previewAlt: 'Vista previa de la foto que elegiste',
  pdfNombre: 'Documento PDF',
  fotoOriginalGeo: 'Dejamos esta foto como la tomaste, para no perder la ubicación que trae guardada.',
  fotoReducidaGeo:
    'Esta foto pesaba mucho y la hicimos más liviana. Al hacerlo se pierde la ubicación que traía guardada: escribe la dirección abajo, en “Número o dato del documento”.',
  paso2: '2. Fechas',
  labelEmitido: 'Fecha en que sacaron el documento',
  hintEmitido: 'La fecha que aparece en el documento.',
  labelVence: '¿El documento vence?',
  venceSi: 'Sí, vence',
  venceNo: 'No vence',
  labelFechaVence: 'Fecha de vencimiento',
  hintFechaVence: 'La fecha hasta la que sirve el documento.',
  venceYaPaso: 'Esa fecha ya pasó: el documento aparecerá como vencido.',
  labelReferencia: 'Número o dato del documento',
  hintReferencia: 'Si el documento tiene un número, escríbelo. Si no, déjalo vacío.',
  boton: 'Subir documento',
  subiendo: (p: number) => `Subiendo… ${p} %`,
  subiendoSinPorcentaje: 'Subiendo…',
  exitoTitulo: 'Listo. Tu documento quedó en revisión.',
  exitoNota: 'Todavía no cuenta como aceptado. Te mostramos su estado en tu avance.',
  reintentar: 'Intentar de nuevo',
  errorRed: 'No se pudo subir. Revisa tu internet e intenta de nuevo. Tu archivo sigue aquí.',
  errorServidor: 'No pudimos guardar el documento. Intenta de nuevo en un momento. Tu archivo sigue aquí.',
  errorGrande: 'El archivo es muy grande. Usa un PDF de hasta 4 MB o una foto.',
  errores: {
    sinArchivo: 'Elige un archivo primero.',
    tipoNoPermitido: 'Ese archivo no sirve. Elige una foto (JPG, PNG o WebP) o un PDF.',
    pdfGrande: (mb: string) =>
      `Este PDF pesa ${mb} MB y el límite es 4 MB. Prueba con un PDF más liviano, o toma una foto del documento.`,
    fotoNoLeida: 'No pudimos leer esa foto. Prueba con otra, o tómala de nuevo.',
    fotoGrande: 'La foto sigue pesando mucho. Prueba con otra foto o con un PDF.',
    emitidoVacio: 'Escribe la fecha en que sacaron el documento.',
    emitidoFuturo: 'Esa fecha todavía no llega. Escribe la fecha en que sacaron el documento.',
    venceSinElegir: 'Elige si el documento vence o no.',
    venceVacio: 'Escribe la fecha de vencimiento.',
    venceAntes: 'La fecha de vencimiento no puede ser antes de la fecha en que sacaron el documento.',
    referenciaLarga: 'Ese texto es muy largo. Usa 60 letras o menos.',
  },
}

/* ----------------------------------------------------------------- documentos */
export const DOCUMENTOS = {
  titulo: 'Tus documentos',
  sub: 'Aquí están los documentos que subiste, con su estado y su fecha de vencimiento.',
  vacio: 'Todavía no subiste ningún documento.',
  vacioAccion: 'Ir a mi avance',
  version: (n: number) => `Versión ${n}`,
  ver: 'Ver archivo',
  gestionar: 'Ver el tema y subir uno nuevo',
  sinTema: 'Este documento no sirve para los temas que elegiste.',
  referencia: (r: string) => `Dato: ${r}`,
  cuenta: (n: number) => (n === 1 ? '1 documento' : `${n} documentos`),
}

/* ---------------------------------------------------------------------- ayuda */
export const AYUDA_PAGINA = {
  titulo: 'Ayuda en palabras simples',
  sub: 'Aquí respondemos las dudas más comunes.',
  preguntas: [
    {
      p: '¿Qué es este portal?',
      r: 'Es un lugar para que el dueño de un negocio turístico reúna sus documentos y vea qué le falta. Funciona bien desde el celular.',
    },
    {
      p: '¿Subir un documento me da un sello?',
      r: 'No. Este portal no entrega sellos. Tu documento queda “en revisión”. Cuando una persona del equipo lo revisa y lo acepta, cuenta para tu avance.',
    },
    {
      p: '¿Qué es el código de 6 números?',
      r: 'Es la forma de entrar sin contraseña. Escribes tu correo, te enviamos 6 números y los escribes en la pantalla. Si no te llega, mira en el correo no deseado o pide uno nuevo.',
    },
    {
      p: '¿Qué archivos puedo subir?',
      r: 'Fotos (JPG, PNG o WebP) y PDF. Los PDF pueden pesar hasta 4 MB. Las fotos las hacemos más livianas por ti. Puedes tomar la foto del documento con la cámara del celular.',
    },
    {
      p: '¿Qué significa cada estado?',
      r: 'Sin documento: todavía no subes nada. Lo declaraste: dijiste que cumples, pero no hay documento. En revisión: subiste el documento y falta revisarlo. Aceptado: el documento fue revisado y sirve. Rechazado: no sirvió, y te decimos por qué. Por vencer: vence en 30 días o menos. Vencido: ya pasó su fecha.',
    },
    {
      p: '¿Qué pasa si un documento se vence o lo rechazan?',
      r: 'Sube uno nuevo. El anterior no se borra: queda en tu historial.',
    },
    {
      p: '¿Un mismo documento sirve para varias cosas?',
      r: 'A veces sí. Cuando abres un tema te decimos con qué otras cosas te ayuda el mismo documento.',
    },
    {
      p: '¿Qué pasa con lo que escribo?',
      r: 'Mientras escribes, guardamos un borrador en tu celular, para que no lo pierdas si se cierra la página. Los archivos no se guardan como borrador.',
    },
    {
      p: '¿Cómo pido que borren mis datos?',
      r: `Escríbenos a ${CONTACTO_CORREO} y pide que borremos tus datos.`,
    },
  ],
  contactoTitulo: '¿Sigues con dudas?',
  contactoTexto: 'Escríbenos y te ayudamos.',
  volver: 'Volver al portal',
}

/* ----------------------------------------------------------------- privacidad */
export const PRIVACIDAD = {
  titulo: 'Privacidad del portal',
  borradorTitulo: 'Borrador pendiente de revisión jurídica',
  borradorTexto:
    'Este texto describe lo que el portal hace hoy con tus datos. Todavía no lo revisó una persona del área jurídica, así que no debe leerse como una garantía de cumplimiento legal.',
  secciones: [
    {
      t: 'Qué datos guarda el portal',
      items: [
        'Tu correo electrónico.',
        'Los datos de tu negocio: nombre, tipo, municipio, WhatsApp o teléfono y, si lo escribes, el número de RNT.',
        'Los documentos que subes (fotos o PDF) y sus fechas de emisión y vencimiento.',
        'Las cosas que declaras sobre tu negocio.',
        'Cuándo aceptaste este texto y cuál versión era.',
      ],
    },
    {
      t: 'Para qué se usan',
      items: [
        'Para que entres con un código que te enviamos al correo.',
        'Para armar tu expediente y calcular lo que te falta.',
        'Para que el equipo revise tus documentos y confirme que el negocio es tuyo.',
      ],
    },
    {
      t: 'Quién los ve',
      items: [
        'Tú, cuando entras con tu código.',
        'Las personas del equipo que revisan los documentos.',
        'Este portal no publica tus datos ni tus documentos.',
      ],
    },
    {
      t: 'Lo que se guarda en tu celular',
      items: [
        'Una cookie para mantener tu sesión abierta.',
        'Borradores de lo que escribes en los formularios, para que no los pierdas. Se borran cuando guardas o cuando sales. Los archivos no se guardan como borrador.',
      ],
    },
    {
      t: 'Cómo pedir que se borren',
      items: [`Escríbenos a ${CONTACTO_CORREO} y pide que borremos tus datos.`],
    },
  ],
  volver: 'Volver',
}
