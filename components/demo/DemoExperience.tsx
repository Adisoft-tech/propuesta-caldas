'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Coffee, Droplets, Footprints, Compass, Landmark, UtensilsCrossed, Bird, Palette, User, Heart, Baby, Users, Check, RotateCcw, Copy, BedDouble, Phone, Briefcase, Activity, Zap, Feather, Mountain, TreePine, Shuffle, Cookie, Sparkles, Car, Bus, Download, Send, Accessibility, Type, type LucideIcon } from 'lucide-react'
import type { PlanItem, PlanComercio } from '@/lib/plan'
import { SILVER_DEFAULT, MAX_TRASLADO_CORTO_MIN, sanitizeSilver, type SilverPrefs } from '@/lib/silver'
import { TERRITORIO, TERRITORIO_POR_SLUG, traslado } from '@/lib/territorio'
import { GASTRONOMIA_POR_SLUG } from '@/lib/gastronomia'
import { IMAGENES, FOTO_MUNICIPIO } from '@/lib/imagenes'
import { RUTA_POR_ID, type Ruta } from '@/lib/rutas'
import { tx, type X } from './textos'
import { MARCA } from '@/lib/marca'
import { Atribucion } from './MarcaUI'
import type { ResumenViaje } from './cen/Portada'
import ConfirmarDialogo from './ConfirmarUI'
import AyudaHumana from './AyudaHumana'
import { borrarAcompanante, borrarViaje, guardarAcompanante, guardarProgreso, guardarTextoGrande, leerAcompanante, leerProgreso, leerTextoGrande, type Acompanante, type ProgresoGuardado } from '@/lib/progreso'
import { empujar, estadoActual, leerEstado, nuevoSid, reemplazar, retroceder } from './historial'
import Cabecera from '@/components/cen/Cabecera'
import Portada from './cen/Portada'
import Resultado, { type Vista } from './cen/Resultado'
import { PreguntaDias, PreguntaElige, PreguntaIntereses, PreguntaPueblos, PreguntaTranquilo } from './cen/Preguntas'
import { ToggleIdioma } from './cen/ui'
import { cen } from './cen/textos'

/* Tokens de movimiento del proyecto (lib/motion.ts). */
const EASE_OUT = [0.22, 1, 0.36, 1] as const
const SPRING_PILL = { type: 'spring' as const, stiffness: 400, damping: 32 }

/* ---------------------------------------------------------------- i18n */
type Lang = 'es' | 'en'
type Loc = { es: string; en: string }

const t = {
  es: {
    reset: 'Reiniciar demo',
    langLabel: 'Cambiar idioma',
    back: 'Atrás',
    stepOf: (n: number, total: number) => `Paso ${n} de ${total}`,
    introTitle: MARCA.eslogan.es,
    introSub: MARCA.descripcion.es,
    start: 'Empezar',
    introTime: 'Te toma menos de un minuto',
    q1Kicker: 'Pregunta 1 de 9',
    q1Title: '¿Qué planes te provocan?',
    q1Help: 'Marca a la derecha lo que te gusta, a la izquierda lo que no.',
    like: 'Me gusta',
    nope: 'Paso',
    pass: 'Paso',
    ready: '¡Listo!',
    interesSing: 'interés',
    interesPlur: 'intereses',
    plan: 'Plan',
    q2Title: '¿Cuánto dura tu viaje?',
    q2Hint: 'Toca una opción',
    q2More: 'Más días',
    q2MoreHint: 'Escribe cuántos (6 a 12)',
    q2Go: 'Listo',
    days: 'días',
    q3Title: '¿Con quién viajas?',
    q3Hint: 'Toca una opción',
    qRitmoTitle: '¿A qué ritmo quieres ir?',
    qRitmoHint: 'Cuántas cosas por día',
    qEsfuerzoTitle: '¿Cuánto esfuerzo físico?',
    qEsfuerzoHint: 'Para calibrar caminatas y aventura',
    qAlojTitle: '¿Dónde prefieres dormir?',
    qAlojHint: 'Elegimos el alojamiento acorde',
    qSaboresTitle: '¿Qué sabores buscas?',
    qSaboresHint: 'Para el plato y los restaurantes',
    qTransporteTitle: '¿Cómo te vas a mover?',
    qTransporteHint: 'Ajustamos la ruta y las recomendaciones',
    q4Title: '¿A qué municipios quieres ir?',
    q4Hint: 'Elige uno o varios, o déjate sorprender',
    continue: 'Continuar',
    surprise: 'Sorpréndeme',
    selectedCount: (n: number) => `${n} ${n === 1 ? 'municipio' : 'municipios'} seleccionado${n === 1 ? '' : 's'}`,
    interestsLabel: 'Intereses',
    retry: 'Probar de nuevo',
    footer: `${MARCA.nombre} · ${MARCA.por}`,
    itTitle: 'Tu plan por Caldas',
    itSub: (d: string) => `${d} días · fichas del catálogo público de Caldas es Natural`,
    dayLabel: 'Día',
    viewSheet: 'Ver ficha',
    loading: 'Armando tu plan con fichas reales…',
    errTitle: 'No pudimos armar tu plan',
    errBody: 'No pudimos consultar el catálogo de Caldas es Natural. Revisa tu conexión e inténtalo de nuevo.',
    emptyDay: 'Sin fichas para este municipio todavía.',
    startOver: 'Empezar de nuevo',
    maps: 'Maps',
    share: 'Compartir por WhatsApp',
    copy: 'Copiar plan',
    copied: '¡Copiado!',
    mapsAll: 'Abrir la ruta en Google Maps',
    mapTitle: 'Los municipios de tu ruta',
    mapHint: 'Cada municipio señalado y la distancia entre ellos',
    typicalDish: 'Plato típico',
    dishPhotoRef: 'Imagen de referencia',
    eatTitle: 'Dónde comer',
    stayTitle: 'Dónde dormir',
    activitiesTitle: 'Qué hacer',
    sismoTitle: 'Comercios afectados por el sismo',
    sismoHelp: 'Del directorio Es natural ayudar a Caldas — apóyalos comprando local',
    support: 'Apoyar',
    footerGastro: 'Prototipo · Adisoft · fichas reales del catálogo + plato típico por municipio + directorio del sismo',
    /* --- Nuevas etiquetas del resultado por columnas --- */
    swipeDays: 'Desliza para ver los demás días',
    regionLabel: 'Subregión',
    locationLabel: 'Ubicación',
    difficultyLabel: 'Dificultad',
    durationLabel: 'Duración',
    ratingLabel: 'Valoración',
    whatsappLabel: 'WhatsApp',
    webLabel: 'Sitio web',
    phoneLabel: 'Teléfono',
    /* --- Impacto / reactivación --- */
    impactoTitle: 'Impacto de tu plan',
    impactoRuta: (c: number, m: number) =>
      `Tu ruta pasa por ${m} ${m === 1 ? 'municipio afectado' : 'municipios afectados'} por el sismo y ${c} ${c === 1 ? 'comercio' : 'comercios'} del directorio.`,
    impactoIndice: 'Índice de reactivación de la ruta',
    impactoSinDatos: 'sin datos suficientes aún',
    impactoFuentes: (a: number, b: number) => `${a}/${b} fuentes oficiales conectadas`,
    impactoSugeridos: 'Súmalos para apoyar más municipios',
    verTablero: 'Ver el tablero de reactivación',
    dayAfectados: (n: number) => `${n} ${n === 1 ? 'comercio afectado' : 'comercios afectados'}`,
    comercioCerrado: 'Cerrado / evacuado',
    /* --- Sellos y seguridad --- */
    selloVerificarTitle: 'Sello de confianza: aún no verificado',
    sellosLink: 'Sellos de confianza y seguridad del destino',
    sellosHint: 'Ver cómo se verifica un prestador',
    editHintCambios: 'Estás editando: quita, agrega, sube o baja fichas, o mueve días. Puedes deshacer.',
    alertaFuente: 'Fuente',
    alertaEnVivo: 'boletín vigente',
    alertaRespaldo: 'última lectura verificada; puede no estar vigente',
    /* --- Editar itinerario --- */
    editItinerary: 'Editar itinerario',
    editDone: 'Listo',
    editHint: 'Agrega, cambia o quita lugares, restaurantes, alojamientos y operadores.',
    removeItemLabel: 'Quitar',
    addToSection: 'Agregar',
    addFromCatalog: 'Del catálogo',
    addByHand: 'A mano',
    noMoreOptions: 'No hay más fichas del catálogo para este municipio.',
    fieldName: 'Nombre',
    fieldType: 'Tipo (opcional)',
    fieldPlace: 'Dónde queda (opcional)',
    addConfirm: 'Agregar',
    cancel: 'Cancelar',
    customBadge: 'Agregado por ti',
    operadorBadge: 'Operador local',
    operatorsTitle: 'Operadores de turismo afectados',
    operatorsHelp: 'Agencias y operadores del municipio en el directorio del sismo. Contrátalos para el recorrido.',
    /* --- Envío por correo --- */
    approveTitle: 'Aprueba y lleva tu plan',
    approveSub: 'Te lo enviamos al correo con enlaces, mapa, avisos de seguridad y comercios locales. O ábrelo para imprimir.',
    emailField: 'Tu correo',
    nameField: 'Tu nombre (opcional)',
    hasDatesLabel: '¿Ya tienes fechas para el viaje? (opcional)',
    startDateField: 'Fecha de inicio',
    datesNote: 'Si pones fecha, adjuntamos un calendario (.ics) para sumar el plan día por día.',
    sendEmail: 'Enviar a mi correo',
    sending: 'Enviando…',
    sentOkTitle: '¡Listo! Revisa tu correo',
    sentOkBody: (e: string) => `Te enviamos tu plan a ${e}.`,
    noProviderTitle: 'Descarga tu calendario',
    noProviderBody: 'Por ahora no podemos enviar correos desde aquí, pero puedes bajar tu plan como calendario o abrirlo para imprimir.',
    downloadIcs: 'Descargar calendario (.ics)',
    sendErr: 'No pudimos enviar el correo. Inténtalo de nuevo en un momento.',
    sendErrLimite: 'Ya enviamos varios correos desde aquí o a esta dirección. Inténtalo más tarde o descarga el plan.',
    sendErrFirma: 'Este plan cambió desde que lo armamos. Vuelve a armarlo y envíalo de nuevo.',
    emailInvalid: 'Escribe un correo válido.',
    sendAnother: 'Enviar a otro correo',
  },
  en: {
    reset: 'Restart demo',
    langLabel: 'Change language',
    back: 'Back',
    stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
    introTitle: MARCA.eslogan.en,
    introSub: MARCA.descripcion.en,
    start: 'Start',
    introTime: 'Takes under a minute',
    q1Kicker: 'Question 1 of 9',
    q1Title: 'What plans appeal to you?',
    q1Help: 'Mark right what you like, left what you don’t.',
    like: 'Like',
    nope: 'Nope',
    pass: 'Nope',
    ready: 'Done!',
    interesSing: 'interest',
    interesPlur: 'interests',
    plan: 'Plan',
    q2Title: 'How long is your trip?',
    q2Hint: 'Tap an option',
    q2More: 'More days',
    q2MoreHint: 'Type how many (6 to 12)',
    q2Go: 'Done',
    days: 'days',
    q3Title: 'Who are you traveling with?',
    q3Hint: 'Tap an option',
    qRitmoTitle: 'What pace do you want?',
    qRitmoHint: 'How much to fit per day',
    qEsfuerzoTitle: 'How much physical effort?',
    qEsfuerzoHint: 'To calibrate hikes and adventure',
    qAlojTitle: 'Where do you prefer to sleep?',
    qAlojHint: 'We pick lodging accordingly',
    qSaboresTitle: 'What flavors are you after?',
    qSaboresHint: 'For the dish and the restaurants',
    qTransporteTitle: 'How will you get around?',
    qTransporteHint: 'We adjust the route and picks',
    q4Title: 'Which towns do you want to visit?',
    q4Hint: 'Pick one or more, or let us surprise you',
    continue: 'Continue',
    surprise: 'Surprise me',
    selectedCount: (n: number) => `${n} town${n === 1 ? '' : 's'} selected`,
    interestsLabel: 'Interests',
    retry: 'Try again',
    footer: `${MARCA.nombre} · by Adisoft`,
    itTitle: 'Your Caldas plan',
    itSub: (d: string) => `${d} days · listings from the public Caldas es Natural catalog`,
    dayLabel: 'Day',
    viewSheet: 'View listing',
    loading: 'Building your plan with real listings…',
    errTitle: 'We could not build your plan',
    errBody: 'We could not reach the Caldas es Natural catalog. Check your connection and try again.',
    emptyDay: 'No listings for this town yet.',
    startOver: 'Start over',
    maps: 'Maps',
    share: 'Share on WhatsApp',
    copy: 'Copy plan',
    copied: 'Copied!',
    mapsAll: 'Open the route in Google Maps',
    mapTitle: 'The towns on your route',
    mapHint: 'Every town pinned, with the distance between them',
    typicalDish: 'Typical dish',
    dishPhotoRef: 'Reference image',
    eatTitle: 'Where to eat',
    stayTitle: 'Where to stay',
    activitiesTitle: 'What to do',
    sismoTitle: 'Businesses hit by the earthquake',
    sismoHelp: 'From the Es natural ayudar a Caldas directory — support them by buying local',
    support: 'Support',
    footerGastro: 'Prototype · Adisoft · real catalog listings + typical dish per town + earthquake directory',
    /* --- New labels for the column-based result --- */
    swipeDays: 'Swipe to see the other days',
    regionLabel: 'Sub-region',
    locationLabel: 'Location',
    difficultyLabel: 'Difficulty',
    durationLabel: 'Duration',
    ratingLabel: 'Rating',
    whatsappLabel: 'WhatsApp',
    webLabel: 'Website',
    phoneLabel: 'Phone',
    impactoTitle: "Your plan's impact",
    impactoRuta: (c: number, m: number) =>
      `Your route passes through ${m} earthquake-hit ${m === 1 ? 'town' : 'towns'} and ${c} ${c === 1 ? 'business' : 'businesses'} from the directory.`,
    impactoIndice: 'Recovery index of the route',
    impactoSinDatos: 'not enough data yet',
    impactoFuentes: (a: number, b: number) => `${a}/${b} official sources connected`,
    impactoSugeridos: 'Add these to support more towns',
    verTablero: 'Open the recovery dashboard',
    dayAfectados: (n: number) => `${n} affected ${n === 1 ? 'business' : 'businesses'}`,
    comercioCerrado: 'Closed / evacuated',
    /* --- Seals and safety --- */
    selloVerificarTitle: 'Trust seal: not verified yet',
    sellosLink: 'Trust seals and destination safety',
    sellosHint: 'See how a provider gets verified',
    editHintCambios: 'You are editing: remove, add, move listings up or down, or move days. You can undo.',
    alertaFuente: 'Source',
    alertaEnVivo: 'current bulletin',
    alertaRespaldo: 'last verified reading; may be out of date',
    /* --- Edit itinerary --- */
    editItinerary: 'Edit itinerary',
    editDone: 'Done',
    editHint: 'Add, swap or remove places, restaurants, lodging and operators.',
    removeItemLabel: 'Remove',
    addToSection: 'Add',
    addFromCatalog: 'From catalog',
    addByHand: 'By hand',
    noMoreOptions: 'No more catalog listings for this town.',
    fieldName: 'Name',
    fieldType: 'Type (optional)',
    fieldPlace: 'Where it is (optional)',
    addConfirm: 'Add',
    cancel: 'Cancel',
    customBadge: 'Added by you',
    operadorBadge: 'Local operator',
    operatorsTitle: 'Tour operators hit by the quake',
    operatorsHelp: 'Local agencies and operators from the earthquake directory. Hire them for the trip.',
    /* --- Email delivery --- */
    approveTitle: 'Approve and take your plan',
    approveSub: 'We email it to you with links, map, safety notices and local businesses. Or open it to print.',
    emailField: 'Your email',
    nameField: 'Your name (optional)',
    hasDatesLabel: 'Do you have dates for the trip yet? (optional)',
    startDateField: 'Start date',
    datesNote: 'With a date we attach a calendar (.ics) to add the plan day by day.',
    sendEmail: 'Send to my email',
    sending: 'Sending…',
    sentOkTitle: 'Done! Check your inbox',
    sentOkBody: (e: string) => `We sent your plan to ${e}.`,
    noProviderTitle: 'Download your calendar',
    noProviderBody: 'We cannot send emails from here for now, but you can download your plan as a calendar or open it to print.',
    downloadIcs: 'Download calendar (.ics)',
    sendErr: 'We could not send the email. Try again in a moment.',
    sendErrLimite: 'We already sent several emails from here or to this address. Try later or download the plan.',
    sendErrFirma: 'This plan changed since we built it. Build it again and resend it.',
    emailInvalid: 'Enter a valid email.',
    sendAnother: 'Send to another email',
  },
}
type Dict = typeof t['es']

/* ------------------------------------------------------------------ Datos */
type Interes = { id: string; label: Loc; tag: Loc; icon: LucideIcon; from: string; to: string; img?: string }

const INTERESES: Interes[] = [
  { id: 'cafe', label: { es: 'Café', en: 'Coffee' }, tag: { es: 'Fincas, catación y paisaje cultural', en: 'Farms, tasting and cultural landscape' }, icon: Coffee, from: '#7A4B1E', to: '#4E2E12', img: IMAGENES.chinchina.src },
  { id: 'termales', label: { es: 'Aguas termales', en: 'Hot springs' }, tag: { es: 'Descanso entre montañas', en: 'Rest among the mountains' }, icon: Droplets, from: '#1E88C7', to: '#0B4F7A', img: IMAGENES.termales.src },
  { id: 'senderismo', label: { es: 'Naturaleza y senderismo', en: 'Nature and hiking' }, tag: { es: 'Bosques, nevado y miradores', en: 'Forests, snow peak and lookouts' }, icon: Footprints, from: '#2F7D14', to: '#17420A', img: IMAGENES.frailejones.src },
  { id: 'aventura', label: { es: 'Aventura', en: 'Adventure' }, tag: { es: 'Parapente, rafting y canopy', en: 'Paragliding, rafting and canopy' }, icon: Compass, from: '#E8871E', to: '#9A5510', img: IMAGENES['aventura-parapente'].src },
  { id: 'cultura', label: { es: 'Cultura y patrimonio', en: 'Culture and heritage' }, tag: { es: 'Pueblos, arriería y tradición', en: 'Towns, muleteering and tradition' }, icon: Landmark, from: '#8A3FC0', to: '#54237A', img: IMAGENES.neira.src },
  { id: 'gastronomia', label: { es: 'Gastronomía', en: 'Gastronomy' }, tag: { es: 'Cocina de montaña y café', en: 'Mountain cuisine and coffee' }, icon: UtensilsCrossed, from: '#E23E96', to: '#8F1E5C', img: '/gastronomia/pionono.jpg' },
  { id: 'aves', label: { es: 'Avistamiento de aves', en: 'Bird watching' }, tag: { es: 'Reservas y senderos para observar aves', en: 'Reserves and trails for birdwatching' }, icon: Bird, from: '#0EA5A0', to: '#075E5B', img: IMAGENES.colibri.src },
  { id: 'artesanias', label: { es: 'Artesanías', en: 'Crafts' }, tag: { es: 'Tejido, guadua y cerámica', en: 'Weaving, bamboo and ceramics' }, icon: Palette, from: '#C99A00', to: '#856600', img: IMAGENES.artesanias.src },
]

const DIAS = [2, 3, 4, 5]

type Opcion = { id: string; label: Loc; icon: LucideIcon }
const COMPANIA: Opcion[] = [
  { id: 'solo', label: { es: 'Solo/a', en: 'Solo' }, icon: User },
  { id: 'pareja', label: { es: 'En pareja', en: 'As a couple' }, icon: Heart },
  { id: 'familia', label: { es: 'En familia', en: 'With family' }, icon: Baby },
  { id: 'amigos', label: { es: 'Con amigos', en: 'With friends' }, icon: Users },
  { id: 'silver', label: { es: 'Adultos mayores (turismo silver)', en: 'Older adults (silver tourism)' }, icon: Accessibility },
]

const RITMO: Opcion[] = [
  { id: 'tranquilo', label: { es: 'Tranquilo · 2 planes al día', en: 'Relaxed · 2 stops a day' }, icon: Coffee },
  { id: 'equilibrado', label: { es: 'Equilibrado · 3 planes al día', en: 'Balanced · 3 stops a day' }, icon: Activity },
  { id: 'intenso', label: { es: 'Intenso · 4 planes al día', en: 'Packed · 4 stops a day' }, icon: Zap },
]
const ESFUERZO: Opcion[] = [
  { id: 'suave', label: { es: 'Suave · sin caminatas largas', en: 'Easy · no long hikes' }, icon: Feather },
  { id: 'moderado', label: { es: 'Moderado', en: 'Moderate' }, icon: Footprints },
  { id: 'exigente', label: { es: 'Exigente · trekking y aventura', en: 'Demanding · trekking and adventure' }, icon: Mountain },
]
const ALOJAMIENTO: Opcion[] = [
  { id: 'pueblo', label: { es: 'Hotel en el pueblo', en: 'Hotel in town' }, icon: BedDouble },
  { id: 'finca', label: { es: 'Finca, glamping o cabaña', en: 'Farm, glamping or cabin' }, icon: TreePine },
  { id: 'indiferente', label: { es: 'Me es indiferente', en: 'No preference' }, icon: Shuffle },
]
const SABORES: Opcion[] = [
  { id: 'tradicional', label: { es: 'Cocina tradicional', en: 'Traditional cooking' }, icon: UtensilsCrossed },
  { id: 'dulce', label: { es: 'Dulces y repostería', en: 'Sweets and baking' }, icon: Cookie },
  { id: 'cafe', label: { es: 'Café de especialidad', en: 'Specialty coffee' }, icon: Coffee },
  { id: 'todo', label: { es: 'De todo un poco', en: 'A bit of everything' }, icon: Sparkles },
]
const TRANSPORTE: Opcion[] = [
  { id: 'propio', label: { es: 'Carro propio', en: 'Own car' }, icon: Car },
  { id: 'publico', label: { es: 'Transporte público', en: 'Public transport' }, icon: Bus },
  { id: 'operador', label: { es: 'Con un operador turístico', en: 'With a tour operator' }, icon: Compass },
]

// Los 27 municipios de Caldas (nombre, altitud y coordenadas de lib/territorio.ts, con fuente
// Wikidata). Primero los más visitados; luego el resto por orden alfabético. La subregión sale de
// lib/gastronomia.ts. Los nombres se mantienen iguales en ambos idiomas.
type Muni = { id: string; label: string; img?: string; sub?: string; altitud: number }
const MUNI_PRIMEROS = [
  'manizales', 'villamaria', 'chinchina', 'neira', 'salamina', 'aguadas', 'pensilvania',
  'riosucio', 'marmato', 'supia', 'anserma', 'belalcazar', 'la-dorada',
]
const MUNICIPIOS: Muni[] = [
  ...MUNI_PRIMEROS,
  ...TERRITORIO.map((t) => t.slug).filter((sl) => !MUNI_PRIMEROS.includes(sl)).sort((a, b) =>
    TERRITORIO_POR_SLUG[a]!.nombre.localeCompare(TERRITORIO_POR_SLUG[b]!.nombre, 'es'),
  ),
].map((slug) => {
  const t = TERRITORIO_POR_SLUG[slug]!
  const foto = FOTO_MUNICIPIO[slug]
  return {
    id: slug,
    label: t.nombre,
    img: foto ? IMAGENES[foto].src : undefined,
    sub: GASTRONOMIA_POR_SLUG[slug]?.subregion,
    altitud: t.altitud,
  }
})

export type Profile = {
  intereses: string[]
  dias: number | null
  compania: string | null
  ritmo: string | null
  esfuerzo: string | null
  alojamiento: string | null
  sabores: string | null
  transporte: string | null
  municipios: string[]
  /** Preferencias de turismo silver (solo con compania === 'silver'). */
  silver: SilverPrefs | null
  /** Ruta temática de Adisoft elegida en la portada (lib/rutas.ts). */
  ruta: string | null
  /** Eligió «Empezar viaje tranquilo» en la portada: la pregunta de compañía ya está respondida. */
  tranquilo: boolean
  /** Ya respondió las 5 partes de Viaje tranquilo (para mostrarlas marcadas al volver). */
  silverOk: boolean
  /** Tocó «Sorpréndeme» en pueblos: municipios vacío es a propósito (el motor elige). */
  sorpresa: boolean
}
const EMPTY: Profile = {
  intereses: [], dias: null, compania: null, ritmo: null, esfuerzo: null,
  alojamiento: null, sabores: null, transporte: null, municipios: [], silver: null, ruta: null,
  tranquilo: false, silverOk: false, sorpresa: false,
}

type Step =
  | 'intro' | 'intereses' | 'dias' | 'compania' | 'ritmo' | 'esfuerzo' | 'silver'
  | 'alojamiento' | 'sabores' | 'transporte' | 'municipios'
  | 'resultado' | 'mapa' | 'apoya' | 'editar' | 'guardar' | 'enviado'
/* Pantallas que comparten el mismo plan (Resultado se mantiene montado entre ellas). */
const VISTAS_PLAN = new Set<Step>(['resultado', 'mapa', 'apoya', 'editar', 'guardar', 'enviado'])
/* Con turismo silver, las preguntas de ritmo y esfuerzo se reemplazan por una sola
   pantalla específica (ritmo, movilidad, pausas, traslados y accesibilidad). */
const stepsFor = (p: Profile): Step[] =>
  p.compania === 'silver'
    ? [
        'intereses', 'dias', ...(p.tranquilo ? [] : (['compania'] as Step[])), 'silver',
        'alojamiento', 'sabores', 'transporte', 'municipios',
      ]
    : ['intereses', 'dias', 'compania', 'ritmo', 'esfuerzo', 'alojamiento', 'sabores', 'transporte', 'municipios']

/* Etiqueta corta de cada paso, para el stepper del encabezado. */
const STEP_LABELS: Record<Step, Loc> = {
  intro: { es: 'Inicio', en: 'Start' },
  intereses: { es: 'Intereses', en: 'Interests' },
  dias: { es: 'Duración', en: 'Length' },
  compania: { es: 'Compañía', en: 'Company' },
  ritmo: { es: 'Ritmo', en: 'Pace' },
  esfuerzo: { es: 'Esfuerzo', en: 'Effort' },
  silver: { es: 'Turismo silver', en: 'Silver tourism' },
  alojamiento: { es: 'Alojamiento', en: 'Lodging' },
  sabores: { es: 'Sabores', en: 'Flavors' },
  transporte: { es: 'Transporte', en: 'Transport' },
  municipios: { es: 'Municipios', en: 'Towns' },
  resultado: { es: 'Tu plan', en: 'Your plan' },
  mapa: { es: 'Mapa del recorrido', en: 'Route map' },
  apoya: { es: 'Negocios afectados', en: 'Affected businesses' },
  editar: { es: 'Cambiar mi plan', en: 'Change my plan' },
  guardar: { es: 'Guardar mi plan', en: 'Save my plan' },
  enviado: { es: 'Plan enviado', en: 'Plan sent' },
}

/* ---- Guardar el progreso: validación de lo leído del dispositivo ---- */
const PASOS_VALIDOS = new Set<Step>([
  'intro', 'intereses', 'dias', 'compania', 'ritmo', 'esfuerzo', 'silver',
  'alojamiento', 'sabores', 'transporte', 'municipios', 'resultado', 'mapa', 'apoya', 'editar', 'guardar', 'enviado',
])
const PASOS_PREGUNTA = new Set<Step>([...PASOS_VALIDOS].filter((p) => p !== 'intro' && !VISTAS_PLAN.has(p)))

type Retomable = { step: Step; path: Step[]; profile: Profile; lang: Lang; t: number }

/* Nada de lo guardado se da por bueno: cada campo se filtra contra las opciones reales. */
function sanearPerfil(raw: unknown): Profile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const idsDe = (o: { id: string }[]) => new Set(o.map((x) => x.id))
  const uno = (v: unknown, ok: Set<string>) => (typeof v === 'string' && ok.has(v) ? v : null)
  const varios = (v: unknown, ok: Set<string>) =>
    Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && ok.has(x)))] : []
  const dias = typeof r.dias === 'number' && Number.isInteger(r.dias) && r.dias >= 1 && r.dias <= 12 ? r.dias : null
  const compania = uno(r.compania, idsDe(COMPANIA))
  return {
    intereses: varios(r.intereses, idsDe(INTERESES)),
    dias,
    compania,
    ritmo: uno(r.ritmo, idsDe(RITMO)),
    esfuerzo: uno(r.esfuerzo, idsDe(ESFUERZO)),
    alojamiento: uno(r.alojamiento, idsDe(ALOJAMIENTO)),
    sabores: uno(r.sabores, idsDe(SABORES)),
    transporte: uno(r.transporte, idsDe(TRANSPORTE)),
    municipios: varios(r.municipios, idsDe(MUNICIPIOS)),
    silver: compania === 'silver' ? sanitizeSilver(r.silver) : null,
    ruta: typeof r.ruta === 'string' && RUTA_POR_ID[r.ruta] ? r.ruta : null,
    tranquilo: compania === 'silver' && r.tranquilo === true,
    silverOk: compania === 'silver' && r.silverOk === true,
    sorpresa: r.sorpresa === true,
  }
}

function validarProgreso(g: ProgresoGuardado | null): Retomable | null {
  if (!g) return null
  const crudo = g.step as Step
  if (!PASOS_VALIDOS.has(crudo) || crudo === 'intro') return null
  // Las subpantallas del plan (mapa, editar, guardar…) no se retoman: se vuelve al plan.
  const step: Step = VISTAS_PLAN.has(crudo) ? 'resultado' : crudo
  const profile = sanearPerfil(g.profile)
  if (!profile) return null
  // Un viaje recién abierto, sin respuestas, no merece "continuar".
  if (step === 'intereses' && profile.intereses.length === 0 && !profile.compania) return null
  const path = g.path.filter((x): x is Step => PASOS_VALIDOS.has(x as Step)).map((x) => (VISTAS_PLAN.has(x) ? ('resultado' as Step) : x)).filter((x, i, a) => i === 0 || x !== a[i - 1] || x !== 'resultado')
  const ok = path.length >= 2 && path[0] === 'intro' && path[path.length - 1] === step && path.slice(1).every((x) => x !== 'intro')
  return { step, path: ok ? path : ['intro', step], profile, lang: g.lang, t: g.t }
}

/* Firma estable del perfil (orden fijo de campos): identifica a qué viaje pertenece un plan guardado. */
const firmaPerfil = (p: Profile) =>
  JSON.stringify([
    p.intereses, p.dias, p.compania, p.ritmo, p.esfuerzo, p.alojamiento, p.sabores, p.transporte, p.municipios,
    p.silver ? [p.silver.ritmo, p.silver.movilidad, p.silver.pausas, p.silver.traslados, p.silver.priorizarAcc] : null,
    p.ruta,
  ])

/* Respuestas ya dadas, en texto corto, para la tarjeta "Continuar donde quedaste". */
function resumenPerfil(p: Profile, lang: Lang, X: X): string[] {
  const short = (l: string) => l.split(' · ')[0]!.split(' (')[0]!
  const lab = (opts: Opcion[], id: string | null) => {
    const o = opts.find((x) => x.id === id)
    return o ? short(o.label[lang]) : null
  }
  const out: string[] = []
  const its = INTERESES.filter((i) => p.intereses.includes(i.id)).map((i) => i.label[lang])
  if (its.length) out.push(its.join(', '))
  if (p.dias != null) out.push(X.resumenDias(p.dias))
  const c = p.compania === 'silver' ? X.silverChip : lab(COMPANIA, p.compania)
  if (c) out.push(c)
  for (const [opts, id] of [[RITMO, p.ritmo], [ESFUERZO, p.esfuerzo], [ALOJAMIENTO, p.alojamiento], [SABORES, p.sabores], [TRANSPORTE, p.transporte]] as const) {
    const l = lab(opts, id)
    if (l) out.push(l)
  }
  if (p.municipios.length) out.push(X.resumenMunis(p.municipios.length))
  return out
}

function haceCuanto(t: number, lang: Lang): string {
  const min = Math.max(1, Math.round((Date.now() - t) / 60000))
  const rtf = new Intl.RelativeTimeFormat(lang === 'es' ? 'es-CO' : 'en', { numeric: 'auto' })
  if (min < 60) return rtf.format(-min, 'minute')
  const h = Math.round(min / 60)
  if (h < 24) return rtf.format(-h, 'hour')
  return rtf.format(-Math.round(h / 24), 'day')
}

/* Icono por tipo de ficha del catálogo. */
const KIND_ICON: Record<PlanItem['kind'], LucideIcon> = {
  experiencia: Compass,
  gastronomia: UtensilsCrossed,
  alojamiento: BedDouble,
  agencia: Briefcase,
}

/* Edición del itinerario: secciones de fichas + acciones sobre la copia editable. */
type EditSection = 'items' | 'comer' | 'dormir'
type DayEdit = {
  removeItem: (sec: EditSection, idx: number) => void
  moveItem: (sec: EditSection, idx: number, dir: -1 | 1) => void
  addItem: (sec: EditSection, it: PlanItem) => void
  removeOperador: (idx: number) => void
  addOperador: (c: PlanComercio) => void
}

/* ================================================================== Root */
export default function DemoExperience() {
  const [step, setStep] = useState<Step>('intro')
  /* Contador de navegaciones: entra en la `key` de AnimatePresence para que
     volver atrás DURANTE la animación de salida monte un paso nuevo en vez de
     "revivir" el que estaba saliendo (que conservaría su estado interno). */
  const [nav, setNav] = useState(0)
  const [profile, setProfile] = useState<Profile>(EMPTY)
  const [lang, setLang] = useState<Lang>('es')
  const [anuncioPlan, setAnuncioPlan] = useState('')
  const [big, setBig] = useState(false)
  const bigTouched = useRef(false)
  const reduce = useReducedMotion()
  const T = t[lang]
  const X = tx[lang]
  const panelRef = useRef<HTMLElement & HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  /* Viaje guardado en este dispositivo ("Continuar donde quedaste") y confirmación de reinicio. */
  const [guardado, setGuardado] = useState<Retomable | null>(null)
  const [confirmar, setConfirmar] = useState(false)

  /* Historial del navegador: cada paso que se avanza agrega UNA entrada, así el botón
     Atrás del sistema (o el gesto Atrás de Android) vuelve a la pregunta anterior en vez
     de salir del sitio. `pathRef[d]` es el paso de la entrada de profundidad `d`. */
  const sidRef = useRef('')
  const depthRef = useRef(0)
  const pathRef = useRef<Step[]>(['intro'])
  const limpiandoRef = useRef(false)
  const iniciadoRef = useRef(false)

  /* Muestra un paso SIN tocar el historial (lo usan popstate y los respaldos). El paso de
     swipe no guarda posición: al volver a él se reinicia desde el principio, por eso se
     limpian los intereses para no duplicarlos. */
  const aplicar = useCallback((s: Step) => {
    setStep(s)
    setNav((n) => n + 1)
  }, [])

  const go = useCallback((s: Step) => {
    const d = depthRef.current + 1
    pathRef.current = [...pathRef.current.slice(0, d), s]
    depthRef.current = d
    empujar((sidRef.current ||= nuevoSid()), s, d)
    setStep(s)
    setNav((n) => n + 1)
  }, [])

  /* Borra todo lo del viaje (dispositivo y pantalla) y vuelve a la portada. El texto
     grande es una preferencia, no parte del viaje: se conserva. */
  /* Modo acompañante (TER-55): quien ayuda llena el cuestionario y le envía el plan a quien viaja. Solo en el dispositivo. */
  const [acomp, setAcomp] = useState<Acompanante>({ on: false, nombre: '' })
  const cambiarAcomp = useCallback((next: Acompanante) => {
    setAcomp(next)
    if (next.on) guardarAcompanante(next)
    else borrarAcompanante()
  }, [])

  const reset = useCallback(() => {
    borrarViaje()
    setAcomp({ on: false, nombre: '' })
    setGuardado(null)
    setProfile(EMPTY)
    const d = depthRef.current
    depthRef.current = 0
    pathRef.current = ['intro']
    setStep('intro')
    setNav((n) => n + 1)
    if (d > 0) retroceder(d) // vuelve a la entrada base: Atrás desde la portada sale del sitio, como debe
  }, [])

  /* Pide confirmación antes de borrar: solo si hay algo que perder. */
  const pedirReinicio = useCallback(() => {
    if (step === 'intro' && !guardado) return
    setConfirmar(true)
  }, [step, guardado])

  const steps = stepsFor(profile)
  const qIndex = steps.indexOf(step) // -1 en intro/resultado

  /* Al montar: prepara el historial, y recuerda el tamaño de letra elegido en visitas anteriores. */
  useEffect(() => {
    if (iniciadoRef.current) return // StrictMode ejecuta los efectos dos veces
    iniciadoRef.current = true
    const sid = (sidRef.current ||= nuevoSid())
    const previo = estadoActual()
    if (previo && previo.d > 0) {
      // Recarga con entradas de la visita anterior: se vuelve a la base para que Atrás no recorra pasos viejos.
      limpiandoRef.current = true
      if (!retroceder(previo.d)) {
        limpiandoRef.current = false
        reemplazar(sid, 'intro', 0)
      }
    } else {
      reemplazar(sid, 'intro', 0)
    }
    const pref = leerTextoGrande()
    if (pref !== null) {
      bigTouched.current = true
      setBig(pref)
    }
    const a = leerAcompanante()
    if (a?.on) setAcomp(a)
  }, [])

  /* Atrás / Adelante del navegador y del sistema. */
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const st = leerEstado(e.state)
      if (!st) return
      if (st.sid !== sidRef.current) {
        // Entrada de una visita anterior: solo interesa la base, tras una recarga.
        if (limpiandoRef.current) {
          limpiandoRef.current = false
          depthRef.current = 0
          pathRef.current = ['intro']
          reemplazar(sidRef.current, 'intro', 0)
          aplicar('intro')
        }
        return
      }
      depthRef.current = st.d
      const s = (pathRef.current[st.d] ?? st.step) as Step
      if (PASOS_VALIDOS.has(s)) aplicar(s)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [aplicar])

  /* Guarda el viaje en cada cambio (solo en este dispositivo). */
  useEffect(() => {
    if (step === 'intro') return
    guardarProgreso({ step, path: pathRef.current.slice(0, depthRef.current + 1), profile, lang })
  }, [step, profile, lang, nav])

  /* En la portada, ofrece retomar lo guardado. */
  useEffect(() => {
    if (step === 'intro') setGuardado(validarProgreso(leerProgreso()))
  }, [step])

  /* Idioma del documento (WCAG 3.1.1): el lector de pantalla elige la voz según <html lang>.
     Al cambiar ES/EN, también se declara el cambio; al salir del demo vuelve a 'es'. */
  useEffect(() => {
    document.documentElement.lang = lang
    return () => {
      document.documentElement.lang = 'es' // el idioma base de app/layout.tsx
    }
  }, [lang])

  /* Texto grande: escala todo el demo (las medidas están en rem). Se activa solo al
     elegir turismo silver, pero la persona puede cambiarlo cuando quiera. */
  useEffect(() => {
    const el = document.documentElement
    const prev = el.style.fontSize
    if (big) el.style.fontSize = '118%'
    return () => {
      el.style.fontSize = prev
    }
  }, [big])

  /* Al cambiar de paso, el foco pasa al panel: lectores de pantalla y teclado
     arrancan en la pregunta nueva y no en el paso anterior. */
  useEffect(() => {
    if (nav > 0) {
      scrollRef.current?.scrollTo({ top: 0 })
      panelRef.current?.focus({ preventScroll: true })
    }
  }, [nav])

  /* Cambiar una respuesta ya dada (chips del perfil): retrocede por el historial hasta ese paso. */
  const jump = useCallback(
    (target: Step) => {
      const d = depthRef.current
      const k = pathRef.current.lastIndexOf(target, d - 1)
      if (k >= 1 && retroceder(d - k)) return
      go(target)
    },
    [go],
  )

  /* "Atrás" del encabezado: igual que el botón Atrás del sistema. */
  const stepBack = useCallback(() => {
    const i = steps.indexOf(step)
    if (i <= 0) return
    const d = depthRef.current
    if (d > 0 && PASOS_PREGUNTA.has(pathRef.current[d - 1] as Step) && retroceder(1)) return
    aplicar(steps[i - 1]!)
  }, [step, steps, aplicar])

  /* "Continuar donde quedaste": restaura respuestas, paso e historial (para que Atrás funcione). */
  const continuar = useCallback(() => {
    if (!guardado) return
    const g = guardado
    const sid = (sidRef.current ||= nuevoSid())
    const trayecto = g.path
    for (let i = 1; i < trayecto.length; i++) empujar(sid, trayecto[i]!, i)
    pathRef.current = trayecto
    depthRef.current = trayecto.length - 1
    setProfile(g.profile)
    setLang(g.lang)
    setStep(g.step)
    setNav((n) => n + 1)
    setGuardado(null)
  }, [guardado])

  const pickRuta = useCallback(
    (r: Ruta) => {
      setProfile({
        ...EMPTY,
        intereses: r.intereses,
        dias: r.dias.length,
        compania: r.silver ? 'silver' : null,
        silver: r.silver ?? null,
        municipios: [...new Set(r.dias.map((d) => d.slug))],
        ruta: r.id,
        tranquilo: !!r.silver,
        silverOk: !!r.silver,
      })
      if (r.silver && !bigTouched.current) setBig(true)
      go('resultado')
    },
    [go],
  )

  const toggleBig = () => {
    const next = !big
    bigTouched.current = true
    setBig(next)
    guardarTextoGrande(next)
  }

  /* Tarjeta "Tienes un viaje sin terminar" de la portada. */
  const resume: ResumenViaje | null =
    step === 'intro' && guardado
      ? {
          paso:
            guardado.step === 'resultado'
              ? ''
              : X.resumePaso(
                  Math.max(1, stepsFor(guardado.profile).indexOf(guardado.step) + 1),
                  stepsFor(guardado.profile).length,
                  STEP_LABELS[guardado.step][lang],
                ),
          chips: resumenPerfil(guardado.profile, lang, X),
          hayPlan: guardado.step === 'resultado',
          cuando: haceCuanto(guardado.t, lang),
          onContinuar: continuar,
          onNuevo: () => setConfirmar(true),
        }
      : null

  /* Siguiente pregunta según el perfil ACTUAL (la lista de pasos cambia con la compañía). */
  const siguiente = (p: Profile = profile) => {
    const lista = stepsFor(p)
    const i = lista.indexOf(step)
    go(lista[i + 1] ?? 'resultado')
  }
  const C = cen[lang]
  const nPregunta = qIndex + 1
  const totalPreguntas = steps.length
  const opcionesDe = (o: Opcion[], dic: Record<string, string>) => o.map((x) => ({ id: x.id, label: dic[x.id] ?? x.label[lang] }))
  const controles = (sobreFoto: boolean) => (
    <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={toggleBig}
        aria-pressed={big}
        aria-label={big ? C.textoNormal : C.textoGrande}
        className={`grid h-[44px] w-[44px] cursor-pointer place-items-center rounded-full border-2 text-base font-extrabold ${
          big ? 'border-cen-verde bg-cen-verde text-white' : sobreFoto ? 'border-white bg-white text-cen-verde-hover' : 'border-[#d9d5c6] bg-white text-cen-verde-hover'
        }`}
      >
        <span aria-hidden>A<span className="text-[0.7em]">A</span></span>
      </button>
      <AyudaHumana lang={lang} variante="icono" />
      <ToggleIdioma lang={lang} onChange={setLang} etiqueta={C.idiomaGrupo} sobreFoto={sobreFoto} />
      {step !== 'intro' && (
        <button
          type="button"
          onClick={pedirReinicio}
          className="hidden min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#d9d5c6] bg-white px-4 text-[15px] font-bold text-cen-texto hover:border-cen-verde sm:inline-flex"
        >
          <RotateCcw className="h-4 w-4" aria-hidden /> {X.reiniciarCorto}
        </button>
      )}
    </div>
  )

  return (
    <div ref={scrollRef} className="cen-root h-dvh overflow-y-auto">
      {/* Anuncio para lectores de pantalla al cambiar de pregunta */}
      <div className="sr-only" aria-live="polite" role="status">
        {qIndex >= 0 ? `${C.pregunta(nPregunta, totalPreguntas)}: ${STEP_LABELS[step][lang]}` : step === 'resultado' ? STEP_LABELS.resultado[lang] : ''}
      </div>
      {/* Anuncios del plan ("Armando tu plan…", "Plan listo: 3 días, 3 municipios"): un solo mensaje por
          cambio de estado. Siempre montada para que los lectores la tengan registrada antes del cambio. */}
      <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
        {anuncioPlan}
      </div>

      {step === 'intro' ? (
        <div ref={panelRef} tabIndex={-1} data-paso="intro" className="outline-none">
          <Portada
            C={C}
            X={X}
            lang={lang}
            derecha={controles(true)}
            resume={resume}
            onEmpezar={() => {
              setProfile(EMPTY)
              go('intereses')
            }}
            onSilver={() => {
              setProfile({ ...EMPTY, compania: 'silver', silver: SILVER_DEFAULT, tranquilo: true })
              if (!bigTouched.current) setBig(true)
              go('intereses')
            }}
            onPickRuta={pickRuta}
            onAcompanante={() => {
              cambiarAcomp({ on: true, nombre: '' })
              setProfile(EMPTY)
              go('intereses')
            }}
          />
        </div>
      ) : (
        <>
          <Cabecera derecha={controles(false)} alInicio={{ onClick: pedirReinicio, etiqueta: C.irAlInicio }} />
          {acomp.on && qIndex >= 0 && (
            <div className="border-b border-cen-linea bg-cen-seleccion">
              <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-3 px-4 py-2 sm:px-8">
                <p className="m-0 flex min-w-0 items-center gap-2 text-base font-medium">
                  <Users className="h-5 w-5 shrink-0 text-cen-verde-hover" aria-hidden /> <span className="min-w-0">{X.acompBanner}</span>
                </p>
                <button type="button" onClick={() => cambiarAcomp({ on: false, nombre: '' })} className="min-h-[44px] shrink-0 cursor-pointer text-base font-bold text-cen-verde-hover underline underline-offset-4">
                  {X.acompBannerSalir}
                </button>
              </div>
            </div>
          )}
          <main key={VISTAS_PLAN.has(step) ? 'plan' : `${step}-${nav}`} ref={panelRef} tabIndex={-1} data-paso={step} className="outline-none">
            {step === 'intereses' && (
              <PreguntaIntereses
                C={C}
                lang={lang}
                n={nPregunta}
                total={totalPreguntas}
                opciones={INTERESES.map((i) => ({ id: i.id, img: i.img }))}
                valor={profile.intereses}
                onChange={(intereses) => setProfile((p) => ({ ...p, intereses }))}
                onNext={() => siguiente()}
              />
            )}

            {step === 'dias' && (
              <PreguntaDias
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                valor={profile.dias}
                onChange={(dias) => setProfile((p) => ({ ...p, dias }))}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'compania' && (
              <PreguntaElige
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                rotulo={C.q3Rotulo}
                titulo={C.q3Titulo}
                ayuda={C.q3Ayuda}
                opciones={opcionesDe(COMPANIA, C.compania)}
                valor={profile.compania}
                onChange={(id) => {
                  if (id === 'silver') {
                    setProfile((p) => ({ ...p, compania: id, silver: p.silver ?? SILVER_DEFAULT, ritmo: null, esfuerzo: null }))
                    if (!bigTouched.current) setBig(true)
                  } else {
                    setProfile((p) => ({ ...p, compania: id, silver: null, silverOk: false, tranquilo: false }))
                  }
                }}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'silver' && (
              <PreguntaTranquilo
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                inicial={profile.silver ?? SILVER_DEFAULT}
                yaRespondio={profile.silverOk}
                onDone={(silver) => {
                  const next = { ...profile, silver, silverOk: true }
                  setProfile(next)
                  siguiente(next)
                }}
                onVolver={stepBack}
              />
            )}

            {step === 'ritmo' && (
              <PreguntaElige
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                rotulo={C.q4Rotulo}
                titulo={C.q4Titulo}
                opciones={opcionesDe(RITMO, C.ritmo)}
                valor={profile.ritmo}
                onChange={(id) => setProfile((p) => ({ ...p, ritmo: id }))}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'esfuerzo' && (
              <PreguntaElige
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                rotulo={C.q5Rotulo}
                titulo={C.q5Titulo}
                ayuda={C.q5Ayuda}
                opciones={opcionesDe(ESFUERZO, C.esfuerzo)}
                valor={profile.esfuerzo}
                onChange={(id) => setProfile((p) => ({ ...p, esfuerzo: id }))}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'alojamiento' && (
              <PreguntaElige
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                rotulo={C.q6Rotulo}
                titulo={C.q6Titulo}
                ayuda={C.q6Ayuda}
                opciones={opcionesDe(ALOJAMIENTO, C.alojamiento)}
                valor={profile.alojamiento}
                onChange={(id) => setProfile((p) => ({ ...p, alojamiento: id }))}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'sabores' && (
              <PreguntaElige
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                rotulo={C.q7Rotulo}
                titulo={C.q7Titulo}
                ayuda={C.q7Ayuda}
                opciones={opcionesDe(SABORES, C.sabores)}
                valor={profile.sabores}
                onChange={(id) => setProfile((p) => ({ ...p, sabores: id }))}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'transporte' && (
              <PreguntaElige
                C={C}
                n={nPregunta}
                total={totalPreguntas}
                rotulo={C.q8Rotulo}
                titulo={C.q8Titulo}
                ayuda={C.q8Ayuda}
                opciones={opcionesDe(TRANSPORTE, C.transporte)}
                valor={profile.transporte}
                onChange={(id) => setProfile((p) => ({ ...p, transporte: id }))}
                onNext={() => siguiente()}
                onVolver={stepBack}
              />
            )}

            {step === 'municipios' && (
              <PreguntaPueblos
                C={C}
                lang={lang}
                n={nPregunta}
                total={totalPreguntas}
                pueblos={MUNICIPIOS.map((m) => ({ id: m.id, label: m.label, sub: m.sub ?? '', altitud: m.altitud }))}
                valor={profile.municipios}
                sorpresa={profile.sorpresa}
                trayectosCortos={profile.compania === 'silver' && profile.silver?.traslados === 'cortos'}
                lejos={(() => {
                  if (!(profile.compania === 'silver' && profile.silver?.traslados === 'cortos')) return null
                  const sel = profile.municipios
                  let peor: { a: string; b: string; min: number } | null = null
                  for (let i = 0; i < sel.length; i++)
                    for (let j = i + 1; j < sel.length; j++) {
                      const m = traslado(sel[i]!, sel[j]!)?.min ?? 0
                      if (m > MAX_TRASLADO_CORTO_MIN && (!peor || m > peor.min)) peor = { a: TERRITORIO_POR_SLUG[sel[i]!]?.nombre ?? sel[i]!, b: TERRITORIO_POR_SLUG[sel[j]!]?.nombre ?? sel[j]!, min: m }
                    }
                  return peor
                })()}
                onToggle={(id) =>
                  setProfile((p) => ({
                    ...p,
                    sorpresa: false,
                    municipios: p.municipios.includes(id) ? p.municipios.filter((m) => m !== id) : [...p.municipios, id],
                  }))
                }
                onSorpresa={() => setProfile((p) => ({ ...p, municipios: [], sorpresa: true }))}
                onQuitarSorpresa={() => setProfile((p) => ({ ...p, sorpresa: false }))}
                onNext={() => go('resultado')}
                onVolver={stepBack}
              />
            )}

            {VISTAS_PLAN.has(step) && (
              <Resultado
                vista={step as Vista}
                ir={(v) => go(v)}
                profile={profile}
                lang={lang}
                C={C}
                X={X}
                T={T}
                acomp={acomp}
                onAcomp={cambiarAcomp}
                onAnunciar={setAnuncioPlan}
                onCambiarRespuestas={() => jump('intereses')}
                onReset={pedirReinicio}
              />
            )}
          </main>
          <footer className="mx-auto max-w-[1120px] px-4 pb-8 pt-2 sm:px-8">
            {/* En móvil «Reiniciar» no cabe en la cabecera (el logo también vuelve al inicio): va aquí. */}
            <button type="button" onClick={pedirReinicio} className="mb-3 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-base font-bold text-cen-verde-hover underline underline-offset-4 sm:hidden">
              <RotateCcw className="h-4 w-4" aria-hidden /> {X.reiniciarCorto}
            </button>
            <Atribucion lang={lang} />
          </footer>
        </>
      )}

      <ConfirmarDialogo
        open={confirmar}
        titulo={X.confirmTitulo}
        texto={X.confirmTexto}
        si={X.confirmSi}
        no={X.confirmNo}
        cerrar={X.cerrar}
        onSi={() => {
          setConfirmar(false)
          reset()
        }}
        onNo={() => setConfirmar(false)}
      />
    </div>
  )
}
