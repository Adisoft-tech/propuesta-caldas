/* ============================================================================
 * Sellos de confianza verificables — prototipo
 * ----------------------------------------------------------------------------
 * Modelo (puro, sin red, ejecutable en servidor y cliente):
 *  - 4 módulos: Origen, Sostenibilidad, Seguridad (los de la ficha del Reto 3.3)
 *    + Accesibilidad (turismo silver).
 *  - 4 niveles por módulo: 0 Listado · 1 Declarado · 2 Documentado · 3 Verificado.
 *    El nivel NUNCA lo da una afirmación libre: lo da la evidencia (declaración,
 *    documento vigente o auditoría de muestreo).
 *  - Anti-greenwashing por construcción: el sello solo "afirma" lo que tiene
 *    evidencia vigente, y siempre publica lo que NO afirma.
 *  - Costo accesible: un mismo documento cubre criterios de varios módulos
 *    (`reutilizacion`) y la auditoría de campo es de muestreo.
 *
 * Los criterios son una PROPUESTA del prototipo: se validan con el aliado auditor
 * y con las normas vigentes antes de emitir un solo sello real. Los expedientes
 * de EXPEDIENTES_DEMO son ilustrativos (prestadores ficticios, rotulados "demo").
 * Ningún prestador real figura como verificado.
 * ==========================================================================*/

export type ModuloId = 'origen' | 'sostenibilidad' | 'seguridad' | 'accesibilidad'
export type Nivel = 0 | 1 | 2 | 3

export const MODULOS: {
  id: ModuloId
  nombre: string
  pregunta: string
  color: string
}[] = [
  { id: 'origen', nombre: 'Origen', pregunta: '¿Es quien dice ser, está donde dice estar y de dónde viene lo que ofrece?', color: '#2F7D14' },
  { id: 'sostenibilidad', nombre: 'Sostenibilidad', pregunta: '¿Lo que afirma sobre su impacto ambiental y social tiene soporte?', color: '#0EA5A0' },
  { id: 'seguridad', nombre: 'Seguridad', pregunta: '¿Está preparado para recibir visitantes con seguridad, también después del sismo?', color: '#E8871E' },
  { id: 'accesibilidad', nombre: 'Accesibilidad', pregunta: '¿Sirve para adultos mayores y personas con movilidad reducida?', color: '#8A3FC0' },
]

export const NIVELES: {
  n: Nivel
  nombre: string
  quien: string
  descripcion: string
  costo: string
}[] = [
  { n: 0, nombre: 'Listado', quien: 'Nadie', descripcion: 'Aparece en el catálogo. No hay evidencia revisada.', costo: 'Sin costo' },
  { n: 1, nombre: 'Declarado', quien: 'El prestador', descripcion: 'Declara cumplir los criterios. Es una afirmación, no una verificación.', costo: 'Diseñado para costo cero' },
  { n: 2, nombre: 'Documentado', quien: 'Revisión documental', descripcion: 'Cada criterio tiene un documento vigente revisado.', costo: 'Diseñado para costo cero (revisión digital)' },
  { n: 3, nombre: 'Verificado', quien: 'Auditor aliado', descripcion: 'Un auditor validó en campo, por muestreo, el expediente documentado.', costo: 'Auditoría de muestreo, compartida entre módulos' },
]

/* ---------------------------------------------------------------- documentos */
export type DocId =
  | 'rnt' | 'camara' | 'geo' | 'proveedores' | 'trazabilidad'
  | 'residuos' | 'agua-energia' | 'laboral' | 'ambiental'
  | 'emergencia' | 'estructural' | 'primeros-auxilios' | 'poliza'
  | 'acceso' | 'banos' | 'ruta-pausada' | 'salud'

export const DOCS: Record<DocId, string> = {
  rnt: 'Registro Nacional de Turismo vigente',
  camara: 'Registro mercantil / existencia legal',
  geo: 'Fotos georreferenciadas del establecimiento',
  proveedores: 'Lista de proveedores locales con facturas',
  trazabilidad: 'Registro de origen del producto distintivo',
  residuos: 'Plan de manejo de residuos',
  'agua-energia': 'Registro de consumo y medidas de ahorro de agua y energía',
  laboral: 'Soporte de empleo local y condiciones laborales',
  ambiental: 'Permiso o concepto ambiental (si opera en área natural)',
  emergencia: 'Plan de emergencia y evacuación',
  estructural: 'Concepto de inspección estructural post-sismo',
  'primeros-auxilios': 'Certificado de primeros auxilios del personal',
  poliza: 'Póliza de responsabilidad civil',
  acceso: 'Evidencia de acceso sin escaleras o con rampa/ascensor',
  banos: 'Evidencia de baños adaptados',
  'ruta-pausada': 'Descripción de rutas pausadas con puntos de descanso',
  salud: 'Protocolo de atención a adultos mayores y centro de salud cercano',
}

/* ----------------------------------------------------------------- criterios */
export type Criterio = {
  id: string
  modulo: ModuloId
  texto: string
  /** Si es crítico, debe cumplirse al nivel completo para que el módulo suba. */
  critico: boolean
  /** Documentos que lo acreditan (cualquiera de ellos). */
  acepta: DocId[]
  /** Lo que el sello puede afirmar públicamente cuando está acreditado. */
  afirmacion: string
}

export const CRITERIOS: Criterio[] = [
  // ORIGEN
  { id: 'or-legal', modulo: 'origen', texto: 'Existencia legal y registro vigente', critico: true, acepta: ['rnt', 'camara'], afirmacion: 'Existe legalmente y tiene su registro al día.' },
  { id: 'or-ubic', modulo: 'origen', texto: 'Ubicación verificable', critico: true, acepta: ['geo', 'rnt'], afirmacion: 'Su ubicación fue comprobada.' },
  { id: 'or-prov', modulo: 'origen', texto: 'Proveedores locales identificados', critico: false, acepta: ['proveedores'], afirmacion: 'Compra a proveedores locales identificables.' },
  { id: 'or-traz', modulo: 'origen', texto: 'Trazabilidad del producto distintivo', critico: false, acepta: ['trazabilidad', 'proveedores'], afirmacion: 'Puede rastrear el origen de su producto distintivo.' },
  // SOSTENIBILIDAD
  { id: 'so-resid', modulo: 'sostenibilidad', texto: 'Manejo de residuos', critico: true, acepta: ['residuos'], afirmacion: 'Tiene un plan de manejo de residuos documentado.' },
  { id: 'so-agua', modulo: 'sostenibilidad', texto: 'Uso de agua y energía medido', critico: false, acepta: ['agua-energia'], afirmacion: 'Mide su consumo de agua y energía.' },
  { id: 'so-soc', modulo: 'sostenibilidad', texto: 'Empleo local y condiciones laborales', critico: true, acepta: ['laboral'], afirmacion: 'Genera empleo local con soporte de sus condiciones laborales.' },
  { id: 'so-bio', modulo: 'sostenibilidad', texto: 'Permisos ambientales donde aplica', critico: false, acepta: ['ambiental'], afirmacion: 'Cuenta con el concepto ambiental que le aplica.' },
  // SEGURIDAD
  { id: 'se-emerg', modulo: 'seguridad', texto: 'Plan de emergencia y evacuación', critico: true, acepta: ['emergencia'], afirmacion: 'Tiene plan de emergencia y evacuación vigente.' },
  { id: 'se-estr', modulo: 'seguridad', texto: 'Condición estructural revisada tras el sismo', critico: true, acepta: ['estructural'], afirmacion: 'Su condición estructural fue revisada tras el sismo.' },
  { id: 'se-pa', modulo: 'seguridad', texto: 'Personal con primeros auxilios', critico: false, acepta: ['primeros-auxilios'], afirmacion: 'Su personal tiene formación en primeros auxilios.' },
  { id: 'se-seg', modulo: 'seguridad', texto: 'Póliza de responsabilidad', critico: false, acepta: ['poliza'], afirmacion: 'Tiene póliza de responsabilidad civil.' },
  // ACCESIBILIDAD (turismo silver)
  { id: 'ac-acc', modulo: 'accesibilidad', texto: 'Acceso sin escaleras o con rampa', critico: true, acepta: ['acceso'], afirmacion: 'Ofrece acceso sin escaleras o con rampa/ascensor.' },
  { id: 'ac-bano', modulo: 'accesibilidad', texto: 'Baños adaptados', critico: true, acepta: ['banos'], afirmacion: 'Tiene baños adaptados.' },
  { id: 'ac-ruta', modulo: 'accesibilidad', texto: 'Rutas pausadas con descanso', critico: false, acepta: ['ruta-pausada'], afirmacion: 'Propone rutas pausadas con puntos de descanso.' },
  { id: 'ac-salud', modulo: 'accesibilidad', texto: 'Protocolo de salud para adultos mayores', critico: false, acepta: ['salud', 'primeros-auxilios'], afirmacion: 'Tiene protocolo de atención a adultos mayores.' },
]

export const criteriosDe = (m: ModuloId) => CRITERIOS.filter((c) => c.modulo === m)

/* ---------------------------------------------------------------- expediente */
export type DocPresentado = { doc: DocId; fecha: string; vence?: string; referencia?: string }
export type Declaracion = { criterio: string; fecha: string }
export type Auditoria = { modulo: ModuloId; fecha: string; vence?: string; auditor: string }

export type Expediente = {
  id: string
  nombre: string
  municipio: string
  tipo: string
  /** Módulos a los que el prestador se postula. */
  modulos: ModuloId[]
  docs: DocPresentado[]
  declaraciones: Declaracion[]
  auditorias: Auditoria[]
  emitido: string
}

export type EvalCriterio = {
  criterio: Criterio
  /** 0 sin evidencia · 1 declarado · 2 documentado · 3 verificado. */
  tier: Nivel
  /** Documento que lo acredita (si tier ≥ 2). */
  doc?: DocPresentado
  /** Había evidencia pero venció. */
  vencido: boolean
}

export type EvalModulo = {
  modulo: ModuloId
  nivel: Nivel
  criterios: EvalCriterio[]
  /** Qué falta para el siguiente nivel (vacío si ya está en 3). */
  falta: Criterio[]
}

export type Evaluacion = {
  modulos: EvalModulo[]
  /** Nivel global: el mínimo de los módulos a los que se postuló. */
  nivelGlobal: Nivel
  reutilizacion: {
    documentos: number
    criteriosCubiertos: number
    /** Documentos que acreditan criterios de más de un módulo. */
    entreModulos: { doc: DocId; modulos: ModuloId[] }[]
  }
}

const vigente = (vence: string | undefined, hoy: string) => !vence || vence >= hoy

export function evaluar(exp: Expediente, hoyISO: string): Evaluacion {
  const modulos: EvalModulo[] = exp.modulos.map((m) => {
    const auditado = exp.auditorias.some((a) => a.modulo === m && vigente(a.vence, hoyISO))
    const criterios: EvalCriterio[] = criteriosDe(m).map((c) => {
      const docs = exp.docs.filter((d) => c.acepta.includes(d.doc))
      const docVigente = docs.find((d) => vigente(d.vence, hoyISO))
      const declarado = exp.declaraciones.some((d) => d.criterio === c.id)
      let tier: Nivel = 0
      if (declarado) tier = 1
      if (docVigente) tier = 2
      if (docVigente && auditado) tier = 3
      return { criterio: c, tier, doc: docVigente, vencido: docs.length > 0 && !docVigente }
    })

    let nivel: Nivel = 0
    for (const L of [3, 2, 1] as Nivel[]) {
      const crit = criterios.filter((x) => x.criterio.critico)
      const resto = criterios.filter((x) => !x.criterio.critico)
      const critOk = crit.every((x) => x.tier >= L)
      const restoOk = resto.length === 0 || resto.filter((x) => x.tier >= L).length >= Math.ceil(resto.length / 2)
      if (critOk && restoOk) {
        nivel = L
        break
      }
    }
    const objetivo = Math.min(3, nivel + 1) as Nivel
    const falta = nivel === 3 ? [] : criterios.filter((x) => x.tier < objetivo).map((x) => x.criterio)
    return { modulo: m, nivel, criterios, falta }
  })

  const nivelGlobal = (modulos.length ? Math.min(...modulos.map((x) => x.nivel)) : 0) as Nivel

  // Reutilización: documentos presentes y cuántos criterios (de cuántos módulos) acreditan.
  const presentes = [...new Set(exp.docs.map((d) => d.doc))]
  const cubiertos = new Set<string>()
  const entreModulos: { doc: DocId; modulos: ModuloId[] }[] = []
  for (const d of presentes) {
    const cs = CRITERIOS.filter((c) => c.acepta.includes(d) && exp.modulos.includes(c.modulo))
    cs.forEach((c) => cubiertos.add(c.id))
    const ms = [...new Set(cs.map((c) => c.modulo))]
    if (ms.length > 1) entreModulos.push({ doc: d, modulos: ms })
  }
  return {
    modulos,
    nivelGlobal,
    reutilizacion: { documentos: presentes.length, criteriosCubiertos: cubiertos.size, entreModulos },
  }
}

/* Anti-greenwashing: afirmaciones que el sello SÍ puede hacer / lo que NO afirma. */
export function afirmaciones(ev: Evaluacion): { si: { texto: string; modulo: ModuloId; tier: Nivel }[]; no: string[] } {
  const si: { texto: string; modulo: ModuloId; tier: Nivel }[] = []
  const no: string[] = []
  for (const m of ev.modulos) {
    for (const c of m.criterios) {
      if (c.tier >= 2) si.push({ texto: c.criterio.afirmacion, modulo: m.modulo, tier: c.tier })
      else if (c.tier === 1) no.push(`${c.criterio.texto}: solo declarado, sin evidencia revisada.`)
      else no.push(`${c.criterio.texto}: ${c.vencido ? 'la evidencia venció.' : 'sin evidencia.'}`)
    }
  }
  no.push('El sello no es una garantía de calidad del servicio, de precios ni de resultados.')
  no.push('No reemplaza permisos ni inspecciones que exijan las autoridades.')
  return { si, no }
}

/* ---------------------------------------------------- huella (verificabilidad) */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o).sort().map((k) => `${JSON.stringify(k)}:${canon(o[k])}`).join(',')}}`
  }
  return JSON.stringify(v)
}

/** SHA-256 (hex) del expediente + su evaluación: cualquier cambio altera la huella. */
export async function huella(exp: Expediente, ev: Evaluacion): Promise<string> {
  const payload = canon({
    exp,
    niveles: ev.modulos.map((m) => [m.modulo, m.nivel]),
    global: ev.nivelGlobal,
  })
  const data = new TextEncoder().encode(payload)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/* ------------------------------------------------ prestadores reales del catálogo */
export type EstadoPublico = { nivel: Nivel; etiqueta: string; detalle: string; rnt: string | null }

/** Estado público de un prestador real. Hoy, ninguno está verificado: lo único que
 *  puede constar es un RNT que el propio prestador escribió en su ficha. */
export function estadoPublico(...textos: (string | null | undefined)[]): EstadoPublico {
  const t = textos.filter(Boolean).join(' ')
  const rnt = /\bRNT\s*[:#-]?\s*(\d{3,8})/i.exec(t)?.[1] ?? null
  if (rnt) {
    return { nivel: 1, etiqueta: `RNT ${rnt} declarado`, detalle: 'Número de registro escrito por el propio prestador; aún no se verificó.', rnt }
  }
  return { nivel: 0, etiqueta: 'Sin verificar', detalle: 'Aparece en el catálogo; ningún módulo tiene evidencia revisada.', rnt: null }
}

/* ------------------------------------------------------- expedientes de demostración */
/** Fecha de hoy (AAAA-MM-DD) en hora de Colombia: contra ella se evalúan las vigencias. */
export const hoyISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

const F = '2026-11-02'
const V = '2027-11-02'
const A = 'Auditor demostrativo (aliado por definir)'

export const EXPEDIENTES_DEMO: Expediente[] = [
  {
    id: 'DEMO-FINCA',
    nombre: 'Finca cafetera de ejemplo',
    municipio: 'Chinchiná (ejemplo)',
    tipo: 'Experiencia cafetera',
    modulos: ['origen', 'sostenibilidad', 'seguridad', 'accesibilidad'],
    emitido: F,
    docs: [
      { doc: 'rnt', fecha: F, vence: V, referencia: 'RNT de ejemplo' },
      { doc: 'geo', fecha: F },
      { doc: 'proveedores', fecha: F, vence: V },
      { doc: 'trazabilidad', fecha: F, vence: V },
      { doc: 'residuos', fecha: F, vence: V },
      { doc: 'laboral', fecha: F, vence: V },
      { doc: 'agua-energia', fecha: F, vence: V },
      { doc: 'emergencia', fecha: F, vence: V },
      { doc: 'estructural', fecha: F, vence: V },
      { doc: 'primeros-auxilios', fecha: F, vence: V },
      { doc: 'poliza', fecha: F, vence: V },
    ],
    declaraciones: [
      { criterio: 'ac-acc', fecha: F },
      { criterio: 'ac-bano', fecha: F },
      { criterio: 'ac-ruta', fecha: F },
    ],
    auditorias: [
      { modulo: 'origen', fecha: F, vence: V, auditor: A },
      { modulo: 'seguridad', fecha: F, vence: V, auditor: A },
    ],
  },
  {
    id: 'DEMO-HOTEL',
    nombre: 'Hotel del pueblo de ejemplo',
    municipio: 'Salamina (ejemplo)',
    tipo: 'Alojamiento',
    modulos: ['origen', 'seguridad', 'accesibilidad'],
    emitido: F,
    docs: [
      { doc: 'camara', fecha: F, vence: V },
      { doc: 'rnt', fecha: F, vence: V, referencia: 'RNT de ejemplo' },
      { doc: 'proveedores', fecha: F, vence: V },
      { doc: 'emergencia', fecha: F, vence: V },
      { doc: 'estructural', fecha: F, vence: V },
      { doc: 'primeros-auxilios', fecha: F, vence: V },
      { doc: 'acceso', fecha: F, vence: V },
      { doc: 'banos', fecha: F, vence: V },
      { doc: 'ruta-pausada', fecha: F, vence: V },
      { doc: 'salud', fecha: F, vence: V },
    ],
    declaraciones: [],
    auditorias: [
      { modulo: 'accesibilidad', fecha: F, vence: V, auditor: A },
      { modulo: 'seguridad', fecha: F, vence: V, auditor: A },
    ],
  },
  {
    id: 'DEMO-AVENTURA',
    nombre: 'Operador de aventura de ejemplo',
    municipio: 'Villamaría (ejemplo)',
    tipo: 'Operador turístico',
    modulos: ['origen', 'sostenibilidad', 'seguridad'],
    emitido: F,
    docs: [
      { doc: 'rnt', fecha: F, vence: V, referencia: 'RNT de ejemplo' },
      { doc: 'proveedores', fecha: F, vence: V },
      { doc: 'emergencia', fecha: '2025-10-01', vence: '2026-10-01' }, // vencido a propósito
    ],
    declaraciones: [
      { criterio: 'so-resid', fecha: F },
      { criterio: 'so-soc', fecha: F },
      { criterio: 'so-agua', fecha: F },
      { criterio: 'se-estr', fecha: F },
    ],
    auditorias: [],
  },
]

export const expedienteDemo = (id: string) => EXPEDIENTES_DEMO.find((e) => e.id === id)
