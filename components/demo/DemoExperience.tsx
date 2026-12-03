'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Image from 'next/image'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'framer-motion'
import {
  Coffee, Droplets, Footprints, Compass, Landmark, UtensilsCrossed, Bird, Palette,
  User, Heart, Baby, Users, X as XIcon, Check, RotateCcw, MapPin, ArrowRight, ChevronLeft, ChevronRight,
  CalendarDays, CalendarPlus, Wand2, ExternalLink, AlertTriangle, Map, Share2, Copy,
  ChefHat, BedDouble, HeartHandshake, Store, Globe, Phone, MessageCircle,
  Gauge, Clock, Star, Briefcase, TrendingUp, Database,
  Activity, Zap, Feather, Mountain, TreePine, Shuffle, Cookie, Sparkles, Car, Bus,
  Pencil, Plus, Trash2, Mail, Download, Send, CalendarCheck, Loader2, Accessibility, ShieldCheck, Flame,
  Type, Undo2, ArrowUp, ArrowDown, RefreshCw, Lightbulb, Sofa, Route as RouteIcon, Printer, LoaderCircle,
  type LucideIcon,
} from 'lucide-react'
import type { PlanResponse, PlanItem, PlanDay, PlanComercio, PlanImpacto } from '@/lib/plan'
import { buildShareText } from '@/lib/plan'
import { SILVER_DEFAULT, MAX_TRASLADO_CORTO_MIN, sanitizeSilver, type SilverPrefs } from '@/lib/silver'
import { TERRITORIO, TERRITORIO_POR_SLUG, traslado, fmtMin } from '@/lib/territorio'
import { GASTRONOMIA_POR_SLUG } from '@/lib/gastronomia'
import { IMAGENES, FOTO_MUNICIPIO } from '@/lib/imagenes'
import { RUTA_POR_ID, type Ruta } from '@/lib/rutas'
import { consejoDia, consejosCarga } from '@/lib/consejos'
import OptionArt, { hasArt } from './OptionArt'
import { tx, type X } from './textos'
import {
  LeyendaProvider, ModulosDots, ResumenSellosLinea, SelloChip, SellosLeyenda, fichaDeComercio, fichaDeItem,
  fichasDelDia, resumenSellos,
} from './SellosUI'
import { DayLogistica, PausaBloque, SilverMarks, SilverPorQue, SilverStep } from './SilverUI'
import { MARCA } from '@/lib/marca'
import Isotipo from '@/components/marca/Isotipo'
import { Atribucion, Portada, type ResumenViaje } from './MarcaUI'
import ConfirmarDialogo from './ConfirmarUI'
import EnvioPlan from './EnvioPlan'
import AyudaHumana from './AyudaHumana'
import { useCompartir } from './useCompartir'
import {
  borrarAcompanante, borrarViaje, guardarAcompanante, guardarPlan, guardarProgreso, guardarTextoGrande, leerAcompanante, leerPlan,
  leerProgreso, leerTextoGrande, type Acompanante,
  type ProgresoGuardado,
} from '@/lib/progreso'
import { empujar, estadoActual, leerEstado, nuevoSid, reemplazar, retroceder } from './historial'
import ConfianzaResumen from './ConfianzaResumen'
import PlanParaLlevar from './PlanParaLlevar'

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

type Profile = {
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
}
const EMPTY: Profile = {
  intereses: [], dias: null, compania: null, ritmo: null, esfuerzo: null,
  alojamiento: null, sabores: null, transporte: null, municipios: [], silver: null, ruta: null,
}

type Step =
  | 'intro' | 'intereses' | 'dias' | 'compania' | 'ritmo' | 'esfuerzo' | 'silver'
  | 'alojamiento' | 'sabores' | 'transporte' | 'municipios' | 'resultado'
/* Con turismo silver, las preguntas de ritmo y esfuerzo se reemplazan por una sola
   pantalla específica (ritmo, movilidad, pausas, traslados y accesibilidad). */
const stepsFor = (p: Profile): Step[] =>
  p.compania === 'silver'
    ? ['intereses', 'dias', 'compania', 'silver', 'alojamiento', 'sabores', 'transporte', 'municipios']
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
}

/* ---- Guardar el progreso: validación de lo leído del dispositivo ---- */
const PASOS_VALIDOS = new Set<Step>([
  'intro', 'intereses', 'dias', 'compania', 'ritmo', 'esfuerzo', 'silver',
  'alojamiento', 'sabores', 'transporte', 'municipios', 'resultado',
])
const PASOS_PREGUNTA = new Set<Step>([...PASOS_VALIDOS].filter((p) => p !== 'intro' && p !== 'resultado'))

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
  }
}

function validarProgreso(g: ProgresoGuardado | null): Retomable | null {
  if (!g) return null
  const step = g.step as Step
  if (!PASOS_VALIDOS.has(step) || step === 'intro') return null
  const profile = sanearPerfil(g.profile)
  if (!profile) return null
  // Un viaje recién abierto, sin respuestas, no merece "continuar".
  if (step === 'intereses' && profile.intereses.length === 0 && !profile.compania) return null
  const path = g.path.filter((x): x is Step => PASOS_VALIDOS.has(x as Step))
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
  const panelRef = useRef<HTMLDivElement>(null)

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
    if (s === 'intereses') setProfile((p) => (p.intereses.length ? { ...p, intereses: [] } : p))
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
    if (nav > 0) panelRef.current?.focus({ preventScroll: true })
  }, [nav])

  /* Cambiar una respuesta ya dada (chips del perfil): retrocede por el historial hasta ese paso. */
  const jump = useCallback(
    (target: Step) => {
      const d = depthRef.current
      const k = pathRef.current.lastIndexOf(target, d - 1)
      if (k >= 1 && retroceder(d - k)) return
      if (target === 'intereses') setProfile((p) => ({ ...p, intereses: [] }))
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
    setProfile(g.step === 'intereses' ? { ...g.profile, intereses: [] } : g.profile)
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

  return (
    <div className="relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden p-2 sm:p-4">
      <Ambient />

      {/* Una sola tarjeta responsive: sin panel de marca, sin bifurcación móvil/escritorio. */}
      <div className="relative z-10 flex h-[min(880px,94dvh)] max-h-[94dvh] w-full max-w-[1100px] flex-col overflow-hidden rounded-[22px] border border-black/[0.08] bg-[#FBFAF6] shadow-[0_30px_90px_rgba(29,31,27,0.20)] sm:rounded-[32px]">
        {/* Banner: encabezado, anuncios, progreso y resumen del viaje. El contenido va en <main>. */}
        <header className="shrink-0">
        {/* Anuncio para lectores de pantalla al cambiar de paso */}
        <div className="sr-only" aria-live="polite" role="status">
          {qIndex >= 0 ? `${T.stepOf(qIndex + 1, steps.length)}: ${STEP_LABELS[step][lang]}` : step === 'resultado' ? STEP_LABELS.resultado[lang] : ''}
        </div>
        {/* Anuncios del plan ("Armando tu plan…", "Plan listo: 3 días, 3 municipios"): un solo mensaje por
            cambio de estado; el texto rotativo de la carga no se anuncia. Siempre montada para que los
            lectores la tengan registrada antes de que cambie su contenido. */}
        <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
          {anuncioPlan}
        </div>

        {/* Encabezado delgado: marca a la izquierda, texto grande + idioma + reinicio a la derecha */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-black/[0.05] px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <button
            type="button"
            onClick={pedirReinicio}
            aria-label={`${MARCA.nombre} ${MARCA.por}: ${T.start}`}
            className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Isotipo className="h-9 w-9 shrink-0" />
            <span className={`min-w-0 leading-tight ${step === 'intro' ? '' : 'max-[419px]:hidden'}`}>
              <span className="block truncate font-display text-[0.98rem] font-semibold text-ink sm:text-[1.05rem]">{MARCA.nombre}</span>{' '}
              <span className="block truncate text-[0.62rem] font-medium uppercase tracking-[0.14em] text-cloud/70">{MARCA.por}</span>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleBig}
              aria-pressed={big}
              aria-label={big ? X.textoNormal : X.textoGrande}
              title={big ? X.textoNormal : X.textoGrande}
              className={`grid h-11 w-11 cursor-pointer place-items-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] ${
                big ? 'border-accent bg-accent text-white' : 'border-black/[0.08] bg-white text-cloud hover:border-accent/40'
              }`}
            >
              <Type className="h-4 w-4" />
            </button>
            <AyudaHumana lang={lang} variante="icono" />
            <LangToggle lang={lang} onChange={setLang} label={T.langLabel} />
            {step !== 'intro' && (
              <>
                {/* Separado de "Texto grande" y con texto visible: un toque por temblor no debe borrar el viaje. */}
                <span className="mx-1 h-6 w-px bg-black/10" aria-hidden />
                <button
                  type="button"
                  onClick={pedirReinicio}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3.5 text-[0.82rem] font-semibold text-ink transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
                  aria-label={T.reset}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  <span>{X.reiniciarCorto}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Stepper: atrás + "Paso N de M" + etiqueta + segmentos */}
        {qIndex >= 0 && (
          <Stepper
            index={qIndex}
            total={steps.length}
            label={STEP_LABELS[step][lang]}
            canBack={qIndex > 0}
            onBack={stepBack}
            T={T}
          />
        )}

        {/* Modo acompañante: se nota mientras se responde */}
        {acomp.on && qIndex >= 0 && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-trust/20 bg-trust-tint px-4 py-1.5 sm:px-6">
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-ink">
              <Users className="h-4 w-4 shrink-0 text-trust" aria-hidden /> <span className="min-w-0">{X.acompBanner}</span>
            </p>
            <button
              type="button"
              onClick={() => cambiarAcomp({ on: false, nombre: '' })}
              className="min-h-[2.75rem] shrink-0 cursor-pointer text-sm font-semibold text-trust underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {X.acompBannerSalir}
            </button>
          </div>
        )}

        {/* Vista previa viva del perfil: lo ya respondido, tocable para cambiarlo */}
        {qIndex > 0 && <ProfilePreview profile={profile} step={step} lang={lang} X={X} onJump={jump} />}

        </header>

        {/* Contenido */}
        <main className="relative min-h-0 flex-1 overflow-hidden">
          {/* En la portada el h1 es el eslogan; en los demás pasos se declara aquí, solo para lectores. */}
          {step !== 'intro' && <h1 className="sr-only">{MARCA.nombre}</h1>}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${step}-${nav}`}
              ref={panelRef}
              tabIndex={-1}
              data-paso={step}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="absolute inset-0 flex flex-col overflow-y-auto px-4 pb-4 pt-3 outline-none sm:px-6 sm:pb-5"
            >
              {step === 'intro' && (
                <Portada
                  lang={lang}
                  X={X}
                  resume={resume}
                  onStart={() => go('intereses')}
                  onSilver={() => {
                    setProfile({ ...EMPTY, compania: 'silver', silver: SILVER_DEFAULT })
                    if (!bigTouched.current) setBig(true)
                    go('intereses')
                  }}
                  onPickRuta={pickRuta}
                  onAcompanante={() => {
                    cambiarAcomp({ on: true, nombre: '' })
                    go('intereses')
                  }}
                />
              )}

              {step === 'intereses' && (
                <SwipeStep
                  reduce={!!reduce}
                  lang={lang}
                  T={T}
                  liked={profile.intereses}
                  onLike={(id) =>
                    setProfile((p) => ({ ...p, intereses: [...p.intereses, id] }))
                  }
                  onDone={() => go('dias')}
                />
              )}

              {step === 'dias' && (
                <DiasStep
                  T={T}
                  lang={lang}
                  selected={profile.dias}
                  onPick={(d) => {
                    setProfile((p) => ({ ...p, dias: d }))
                    // Si ya eligió el modo silver desde la portada, la pregunta de compañía ya está respondida.
                    go(profile.compania === 'silver' ? 'silver' : 'compania')
                  }}
                />
              )}

              {step === 'compania' && (
                <ChoiceStep
                  group="compania"
                  title={T.q3Title}
                  hint={T.q3Hint}
                  columns={2}
                  options={COMPANIA}
                  lang={lang}
                  selected={profile.compania}
                  onPick={(id) => {
                    if (id === 'silver') {
                      setProfile((p) => ({ ...p, compania: id, silver: p.silver ?? SILVER_DEFAULT, ritmo: null, esfuerzo: null }))
                      if (!bigTouched.current) setBig(true)
                      go('silver')
                    } else {
                      setProfile((p) => ({ ...p, compania: id, silver: null }))
                      go('ritmo')
                    }
                  }}
                />
              )}

              {step === 'silver' && (
                <SilverStep
                  X={X}
                  prefs={profile.silver ?? SILVER_DEFAULT}
                  onChange={(silver) => setProfile((p) => ({ ...p, silver }))}
                  onContinue={() => go('alojamiento')}
                />
              )}

              {step === 'ritmo' && (
                <ChoiceStep
                  group="ritmo"
                  title={T.qRitmoTitle}
                  hint={T.qRitmoHint}
                  columns={1}
                  compact
                  options={RITMO}
                  lang={lang}
                  selected={profile.ritmo}
                  onPick={(id) => {
                    setProfile((p) => ({ ...p, ritmo: id }))
                    go('esfuerzo')
                  }}
                />
              )}

              {step === 'esfuerzo' && (
                <ChoiceStep
                  group="esfuerzo"
                  title={T.qEsfuerzoTitle}
                  hint={T.qEsfuerzoHint}
                  columns={1}
                  compact
                  options={ESFUERZO}
                  lang={lang}
                  selected={profile.esfuerzo}
                  onPick={(id) => {
                    setProfile((p) => ({ ...p, esfuerzo: id }))
                    go('alojamiento')
                  }}
                />
              )}

              {step === 'alojamiento' && (
                <ChoiceStep
                  group="alojamiento"
                  title={T.qAlojTitle}
                  hint={T.qAlojHint}
                  columns={1}
                  compact
                  options={ALOJAMIENTO}
                  lang={lang}
                  selected={profile.alojamiento}
                  onPick={(id) => {
                    setProfile((p) => ({ ...p, alojamiento: id }))
                    go('sabores')
                  }}
                />
              )}

              {step === 'sabores' && (
                <ChoiceStep
                  group="sabores"
                  title={T.qSaboresTitle}
                  hint={T.qSaboresHint}
                  columns={2}
                  options={SABORES}
                  lang={lang}
                  selected={profile.sabores}
                  onPick={(id) => {
                    setProfile((p) => ({ ...p, sabores: id }))
                    go('transporte')
                  }}
                />
              )}

              {step === 'transporte' && (
                <ChoiceStep
                  group="transporte"
                  title={T.qTransporteTitle}
                  hint={T.qTransporteHint}
                  columns={1}
                  compact
                  options={TRANSPORTE}
                  lang={lang}
                  selected={profile.transporte}
                  onPick={(id) => {
                    setProfile((p) => ({ ...p, transporte: id }))
                    go('municipios')
                  }}
                />
              )}

              {step === 'municipios' && (
                <MultiSelectStep
                  T={T}
                  X={X}
                  silver={profile.compania === 'silver' && profile.silver?.traslados === 'cortos'}
                  selected={profile.municipios}
                  onToggle={(id) =>
                    setProfile((p) => ({
                      ...p,
                      municipios: p.municipios.includes(id)
                        ? p.municipios.filter((m) => m !== id)
                        : [...p.municipios, id],
                    }))
                  }
                  onContinue={() => go('resultado')}
                  onSurprise={() => {
                    setProfile((p) => ({ ...p, municipios: [] }))
                    go('resultado')
                  }}
                />
              )}

              {step === 'resultado' && (
                <Result
                  profile={profile}
                  onReset={pedirReinicio}
                  reduce={!!reduce}
                  lang={lang}
                  T={T}
                  X={X}
                  acomp={acomp}
                  onAcomp={cambiarAcomp}
                  onAnunciar={setAnuncioPlan}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Pie: atribución discreta de datos (en la portada y en móvil va dentro del contenido) */}
        {step !== 'intro' && (
          <footer className="hidden shrink-0 px-6 pb-2.5 pt-1 text-center sm:block">
            <Atribucion lang={lang} />
          </footer>
        )}
      </div>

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

/* ============================================================== Stepper */
function Stepper({
  index,
  total,
  label,
  canBack,
  onBack,
  T,
}: {
  index: number
  total: number
  label: string
  canBack: boolean
  onBack: () => void
  T: Dict
}) {
  return (
    <div className="flex shrink-0 items-center gap-3 px-4 pb-1 pt-3 sm:px-6">
      {canBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label={T.back}
          className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.08] bg-white text-cloud transition hover:border-accent/40 hover:text-accent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      ) : (
        <span aria-hidden className="h-10 w-10 shrink-0" />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="shrink-0 text-[0.64rem] font-bold uppercase tracking-[0.16em] text-accent">
            {T.stepOf(index + 1, total)}
          </span>
          <span className="truncate font-display text-[0.9rem] leading-tight text-ink">{label}</span>
        </div>
        <div className="mt-2 flex gap-1" role="presentation">
          {Array.from({ length: total }, (_, i) => (
            <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.08]">
              <motion.div
                className={`h-full rounded-full ${i === index ? 'bg-accent-bright' : 'bg-accent'}`}
                initial={false}
                animate={{ scaleX: i <= index ? 1 : 0 }}
                style={{ transformOrigin: 'left' }}
                transition={{ duration: 0.4, ease: EASE_OUT }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ===================================================== Vista previa del perfil */
/* Muestra, en vivo, lo que la persona ya respondió. Cada chip lleva a su pregunta
   para cambiarla sin perder el resto. */
function ProfilePreview({
  profile, step, lang, X, onJump,
}: {
  profile: Profile
  step: Step
  lang: Lang
  X: X
  onJump: (s: Step) => void
}) {
  const short = (l: string) => l.split(' · ')[0]!.split(' (')[0]!
  const lab = (opts: Opcion[], id: string | null) => {
    const o = opts.find((x) => x.id === id)
    return o ? short(o.label[lang]) : null
  }
  type Chip = { k: Step; node: ReactNode; text: string }
  const chips: Chip[] = []
  const order = stepsFor(profile)
  const cur = order.indexOf(step)
  const done = (k: Step) => order.indexOf(k) < cur

  if (done('intereses') && profile.intereses.length) {
    const its = INTERESES.filter((i) => profile.intereses.includes(i.id))
    chips.push({
      k: 'intereses',
      // El nombre accesible debe contener el texto visible («+3», WCAG 2.5.3) y listar todo lo elegido.
      text:
        its.length > 5
          ? `${its.slice(0, 5).map((i) => i.label[lang]).join(', ')}, +${its.length - 5} (${its.slice(5).map((i) => i.label[lang]).join(', ')})`
          : its.map((i) => i.label[lang]).join(', '),
      node: (
        <span className="inline-flex items-center gap-0.5">
          {its.slice(0, 5).map((i) => {
            const Ic = i.icon
            return <Ic key={i.id} className="h-3.5 w-3.5" aria-hidden />
          })}
          {its.length > 5 && <span className="ml-0.5">+{its.length - 5}</span>}
        </span>
      ),
    })
  }
  if (done('dias') && profile.dias != null) chips.push({ k: 'dias', text: X.resumenDias(profile.dias), node: <>{X.resumenDias(profile.dias)}</> })
  if (done('compania') && profile.compania) {
    const txt = profile.compania === 'silver' ? X.silverChip : lab(COMPANIA, profile.compania)
    if (txt) chips.push({ k: 'compania', text: txt, node: <>{txt}</> })
  }
  if (done('silver') && profile.silver) {
    const sv = profile.silver
    const txt = [
      short(sv.ritmo === 'pausado' ? X.silverRitmoPausado : X.silverRitmoModerado),
      sv.movilidad === 'libre' ? X.silverMovLibre : sv.movilidad === 'apoyo' ? X.silverMovApoyo : X.silverMovSin,
    ].join(' · ')
    chips.push({ k: 'silver', text: txt, node: <>{txt}</> })
  }
  if (done('ritmo') && lab(RITMO, profile.ritmo)) chips.push({ k: 'ritmo', text: lab(RITMO, profile.ritmo)!, node: <>{lab(RITMO, profile.ritmo)}</> })
  if (done('esfuerzo') && lab(ESFUERZO, profile.esfuerzo)) chips.push({ k: 'esfuerzo', text: lab(ESFUERZO, profile.esfuerzo)!, node: <>{lab(ESFUERZO, profile.esfuerzo)}</> })
  if (done('alojamiento') && lab(ALOJAMIENTO, profile.alojamiento)) chips.push({ k: 'alojamiento', text: lab(ALOJAMIENTO, profile.alojamiento)!, node: <>{lab(ALOJAMIENTO, profile.alojamiento)}</> })
  if (done('sabores') && lab(SABORES, profile.sabores)) chips.push({ k: 'sabores', text: lab(SABORES, profile.sabores)!, node: <>{lab(SABORES, profile.sabores)}</> })
  if (done('transporte') && lab(TRANSPORTE, profile.transporte)) chips.push({ k: 'transporte', text: lab(TRANSPORTE, profile.transporte)!, node: <>{lab(TRANSPORTE, profile.transporte)}</> })
  if (chips.length === 0) return null

  return (
    <nav aria-label={X.previewTitulo} className="shrink-0 border-b border-black/[0.04] px-4 pb-1.5 pt-1.5 sm:px-6">
      <ul className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
        {chips.map((c) => (
          <li key={c.k} className="shrink-0">
            <button
              type="button"
              onClick={() => onJump(c.k)}
              aria-label={X.previewCambiar(c.text)}
              title={X.previewCambiar(c.text)}
              className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full border border-accent/20 bg-accent/[0.07] px-2.5 py-0.5 text-[0.7rem] font-semibold text-accent transition hover:border-accent/50 hover:bg-accent/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {c.node}
              <Pencil className="h-2.5 w-2.5 opacity-60" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ============================================================== Lang toggle */
/* Cada idioma se nombra en su propio idioma (y con su `lang`), como pide WCAG 3.1.2. El nombre
   accesible empieza por el texto visible («ES, Español»): WCAG 2.5.3, y así lo exige axe. */
const NOMBRE_IDIOMA: Record<Lang, string> = { es: 'Español', en: 'English' }

function LangToggle({ lang, onChange, label }: { lang: Lang; onChange: (l: Lang) => void; label: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="relative flex h-11 items-center rounded-full border border-black/[0.08] bg-white p-1"
    >
      {(['es', 'en'] as const).map((l) => {
        const active = lang === l
        return (
          <button
            key={l}
            type="button"
            onClick={() => onChange(l)}
            aria-pressed={active}
            aria-label={`${l.toUpperCase()}, ${NOMBRE_IDIOMA[l]}`}
            lang={l}
            className="relative z-10 -my-1 grid h-11 min-w-[44px] cursor-pointer place-items-center rounded-full px-3 text-xs font-bold uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-white"
          >
            {active && (
              <motion.span
                layoutId="langPill"
                className="absolute inset-x-0 inset-y-1 -z-10 rounded-full bg-accent"
                transition={SPRING_PILL}
              />
            )}
            <span className={active ? 'text-white' : 'text-cloud/70'}>{l.toUpperCase()}</span>
          </button>
        )
      })}
    </div>
  )
}

/* ============================================================== Swipe */
function SwipeStep({
  reduce,
  lang,
  T,
  liked,
  onLike,
  onDone,
}: {
  reduce: boolean
  lang: Lang
  T: Dict
  liked: string[]
  onLike: (id: string) => void
  onDone: () => void
}) {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const total = INTERESES.length

  const decide = useCallback(
    (d: number) => {
      setDir(d)
      const item = INTERESES[i]
      if (d > 0 && item) onLike(item.id)
      setI((v) => v + 1)
    },
    [i, onLike],
  )

  useEffect(() => {
    if (i >= total) {
      const t2 = setTimeout(onDone, 260)
      return () => clearTimeout(t2)
    }
  }, [i, total, onDone])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (i >= total) return
      if (e.key === 'ArrowRight') decide(1)
      if (e.key === 'ArrowLeft') decide(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [decide, i, total])

  const done = i >= total
  const actual = INTERESES[i]?.label[lang]

  return (
    <div className="mx-auto flex h-full w-full max-w-[380px] flex-col">
      <div className="mb-3 text-center">
        <h2 className="font-display text-2xl text-ink">{T.q1Title}</h2>
        <p className="mt-1 text-sm text-cloud/70">{T.q1Help}</p>
      </div>

      {/* Mazo — columna centrada de ~380px dentro de la tarjeta ancha */}
      <div className="relative min-h-0 flex-1">
        <AnimatePresence custom={dir}>
          {!done &&
            INTERESES.slice(i, i + 3)
              .map((item, idx) => (
                <DeckCard
                  key={item.id}
                  item={item}
                  offset={idx}
                  isTop={idx === 0}
                  reduce={reduce}
                  lang={lang}
                  T={T}
                  onDecide={decide}
                />
              ))
              .reverse()}
        </AnimatePresence>

        {done && (
          <div className="absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-accent/15 text-accent">
                <Check className="h-7 w-7" />
              </div>
              <p className="font-display text-lg text-ink">{T.ready}</p>
              <p className="text-sm text-cloud/70">
                {liked.length} {liked.length === 1 ? T.interesSing : T.interesPlur}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Botones */}
      {!done && (
        <div className="mt-4 flex shrink-0 items-center justify-center gap-6">
          <button
            type="button"
            onClick={() => decide(-1)}
            aria-label={actual ? `${T.pass}: ${actual}` : T.pass}
            className="grid h-16 w-16 cursor-pointer place-items-center rounded-full border border-black/10 bg-white text-cloud shadow-sm transition hover:border-rose-300 hover:text-rose-500 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            <XIcon className="h-7 w-7" strokeWidth={2.5} />
          </button>
          <div className="text-center">
            <div className="tnum font-display text-lg text-ink">
              {Math.min(i + 1, total)}
              <span className="text-cloud/70">/{total}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => decide(1)}
            aria-label={actual ? `${T.like}: ${actual}` : T.like}
            className="grid h-16 w-16 cursor-pointer place-items-center rounded-full border border-accent/30 bg-accent text-white shadow-md transition hover:bg-accent-hover active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            <Heart className="h-7 w-7 fill-current" />
          </button>
        </div>
      )}
    </div>
  )
}

function DeckCard({
  item,
  offset,
  isTop,
  reduce,
  lang,
  T,
  onDecide,
}: {
  item: Interes
  offset: number
  isTop: boolean
  reduce: boolean
  lang: Lang
  T: Dict
  onDecide: (d: number) => void
}) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-220, 220], [-16, 16])
  const likeOpacity = useTransform(x, [30, 130], [0, 1])
  const nopeOpacity = useTransform(x, [-130, -30], [1, 0])
  const Icon = item.icon

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const off = info.offset.x
    const vel = info.velocity.x
    if (off > 110 || vel > 700) onDecide(1)
    else if (off < -110 || vel < -700) onDecide(-1)
  }

  const variants = {
    exit: reduce
      ? { opacity: 0, transition: { duration: 0.15 } }
      : (d: number) => ({
          x: (d || 1) * 480,
          rotate: (d || 1) * 20,
          opacity: 0,
          transition: { duration: 0.32, ease: 'easeIn' as const },
        }),
  }

  return (
    <motion.div
      className="absolute inset-0"
      // Solo la tarjeta de arriba existe para el lector: las de abajo son decoración de la pila.
      aria-hidden={isTop ? undefined : true}
      style={isTop ? { x, rotate } : undefined}
      drag={isTop && !reduce ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={isTop ? onDragEnd : undefined}
      variants={variants}
      initial={reduce ? { opacity: 0 } : { scale: 0.92, y: 24, opacity: 0 }}
      animate={{ scale: 1 - offset * 0.05, y: offset * 14, opacity: 1 }}
      exit="exit"
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <div
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[28px] p-7 text-white shadow-xl ${
          isTop && !reduce ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{ background: `linear-gradient(155deg, ${item.from}, ${item.to})` }}
      >
        {/* Foto real de fondo (si existe) + scrim para legibilidad */}
        {item.img && (
          <>
            <Image
              src={item.img}
              alt=""
              fill
              sizes="380px"
              className="pointer-events-none select-none object-cover"
              draggable={false}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: `linear-gradient(160deg, ${item.from}CC 0%, ${item.from}66 40%, ${item.to}E6 100%)` }}
            />
          </>
        )}
        {/* textura */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex items-center justify-between">
          <span className="rounded-full bg-white/20 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.14em] backdrop-blur-sm">
            {T.plan}
          </span>
          <Icon className="h-6 w-6 opacity-90" />
        </div>

        <div className="relative">
          <Icon className="mb-3 h-14 w-14 drop-shadow" strokeWidth={1.6} />
          <h3 className="font-display text-[2rem] leading-none drop-shadow-sm">{item.label[lang]}</h3>
          <p className="mt-2 text-sm text-white/90">{item.tag[lang]}</p>
        </div>

        {isTop && !reduce && (
          <>
            <motion.span
              aria-hidden
              style={{ opacity: likeOpacity }}
              className="pointer-events-none absolute left-5 top-6 rotate-[-14deg] rounded-lg border-[3px] border-white px-3 py-1 text-lg font-black uppercase tracking-wide"
            >
              {T.like}
            </motion.span>
            <motion.span
              aria-hidden
              style={{ opacity: nopeOpacity }}
              className="pointer-events-none absolute right-5 top-6 rotate-[14deg] rounded-lg border-[3px] border-white px-3 py-1 text-lg font-black uppercase tracking-wide"
            >
              {T.nope}
            </motion.span>
          </>
        )}
      </div>
    </motion.div>
  )
}

/* ============================================================== Choice */
function ChoiceStep({
  group,
  title,
  hint,
  options,
  selected,
  onPick,
  columns,
  lang,
  compact = false,
}: {
  /** Nombre de la pregunta (elige la ilustración propia de cada opción). */
  group: string
  title: string
  hint: string
  options: Opcion[]
  selected: string | null
  onPick: (id: string) => void
  columns: number
  lang: Lang
  /** Filas horizontales cómodas en una sola columna (preguntas de 3 opciones). */
  compact?: boolean
}) {
  // Deja ver el estado "seleccionado" ~180 ms antes de avanzar, para que el
  // toque se sienta reconocido.
  const [pending, setPending] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const pick = (id: string) => {
    if (timer.current) return // ya hay un avance programado
    setPending(id)
    timer.current = setTimeout(() => {
      timer.current = null
      onPick(id)
    }, 180)
  }
  const current = pending ?? selected

  return (
    <div className="mx-auto flex h-full w-full max-w-[720px] flex-col">
      <div className="mb-5 text-center">
        <h2 className="font-display text-2xl text-ink sm:text-3xl">{title}</h2>
        <p className="mt-1 text-sm text-cloud/70">{hint}</p>
      </div>

      <motion.div
        className={`grid flex-1 content-center gap-3 ${
          compact ? 'grid-cols-1' : columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        }`}
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
      >
        {options.map(({ id, label, icon: Icon }) => {
          const active = current === id
          const art = hasArt(group, id)
          return (
            <motion.button
              key={id}
              type="button"
              onClick={() => pick(id)}
              aria-pressed={active}
              variants={{
                hidden: { opacity: 0, y: 16 },
                show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_OUT } },
              }}
              whileTap={{ scale: 0.97 }}
              className={`group flex min-h-[64px] cursor-pointer items-center gap-4 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] sm:p-5 ${
                active
                  ? 'border-accent bg-accent text-white shadow-md'
                  : 'border-black/[0.08] bg-white text-ink hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md'
              }`}
            >
              <span
                className={`grid shrink-0 place-items-center overflow-hidden rounded-xl transition ${
                  art ? 'h-14 w-14' : 'h-12 w-12'
                } ${active ? (art ? 'bg-white' : 'bg-white/20 text-white') : 'bg-accent/10 text-accent group-hover:bg-accent/15'}`}
              >
                {art ? <OptionArt group={group} id={id} /> : <Icon className="h-5 w-5" />}
              </span>
              <span className="min-w-0 font-display text-[1.02rem] leading-tight sm:text-lg">
                {label[lang]}
              </span>
              {active && <Check className="ml-auto h-5 w-5 shrink-0" strokeWidth={3} />}
            </motion.button>
          )
        })}
      </motion.div>
    </div>
  )
}

/* ============================================ ¿Cuánto dura tu viaje? */
const DIAS_MIN_CUSTOM = 6
const DIAS_MAX_CUSTOM = 12

function DiasStep({
  T,
  lang,
  selected,
  onPick,
}: {
  T: Dict
  lang: Lang
  selected: number | null
  onPick: (dias: number) => void
}) {
  const [pending, setPending] = useState<number | null>(null)
  const [customOpen, setCustomOpen] = useState(selected != null && selected > 5)
  const [customValue, setCustomValue] = useState(selected && selected > 5 ? String(selected) : '7')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  useEffect(() => { if (customOpen) inputRef.current?.focus() }, [customOpen])

  const confirm = (d: number) => {
    if (timer.current) return
    setPending(d)
    timer.current = setTimeout(() => {
      timer.current = null
      onPick(d)
    }, 180)
  }
  const submitCustom = () => {
    const n = Math.round(Number(customValue))
    if (!Number.isFinite(n)) return
    onPick(Math.max(DIAS_MIN_CUSTOM, Math.min(DIAS_MAX_CUSTOM, n)))
  }
  const current = pending ?? selected

  const cardBase =
    'group flex min-h-[64px] cursor-pointer items-center gap-4 rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] sm:p-5'

  return (
    <div className="mx-auto flex h-full w-full max-w-[720px] flex-col">
      <div className="mb-5 text-center">
        <h2 className="font-display text-2xl text-ink sm:text-3xl">{T.q2Title}</h2>
        <p className="mt-1 text-sm text-cloud/70">{T.q2Hint}</p>
      </div>

      <motion.div
        className="grid flex-1 content-center gap-3 grid-cols-1 sm:grid-cols-2"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
      >
        {DIAS.map((d) => {
          const active = current === d && !customOpen
          return (
            <motion.button
              key={d}
              type="button"
              onClick={() => { setCustomOpen(false); confirm(d) }}
              aria-pressed={active}
              variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_OUT } } }}
              whileTap={{ scale: 0.97 }}
              className={`${cardBase} ${
                active
                  ? 'border-accent bg-accent text-white shadow-md'
                  : 'border-black/[0.08] bg-white text-ink hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md'
              }`}
            >
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl transition ${active ? 'bg-white/20 text-white' : 'bg-accent/10 text-accent group-hover:bg-accent/15'}`}>
                <CalendarDays className="h-5 w-5" />
              </span>
              <span className="min-w-0 font-display text-[1.02rem] leading-tight sm:text-lg">
                {d} {T.days}
              </span>
              {active && <Check className="ml-auto h-5 w-5 shrink-0" strokeWidth={3} />}
            </motion.button>
          )
        })}

        {/* Más días — se escribe manualmente */}
        <motion.div
          variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_OUT } } }}
          className={`${cardBase} sm:col-span-2 ${
            customOpen ? 'border-accent bg-white' : 'border-dashed border-accent/40 bg-white text-ink hover:border-accent/60 hover:shadow-md'
          }`}
        >
          {customOpen ? (
            <>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
                <CalendarPlus className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <label htmlFor="dias-custom" className="block text-[0.78rem] font-medium text-cloud/70">
                  {T.q2MoreHint}
                </label>
                <input
                  ref={inputRef}
                  id="dias-custom"
                  type="number"
                  inputMode="numeric"
                  min={DIAS_MIN_CUSTOM}
                  max={DIAS_MAX_CUSTOM}
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitCustom() } }}
                  className="mt-0.5 w-24 rounded-lg border border-black/15 bg-white px-3 py-1.5 font-display text-lg text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
              </div>
              <button
                type="button"
                onClick={submitCustom}
                className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-white"
              >
                {T.q2Go} <ArrowRight className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setCustomOpen(true)} className="flex w-full items-center gap-4 text-left">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent transition group-hover:bg-accent/15">
                <CalendarPlus className="h-5 w-5" />
              </span>
              <span className="min-w-0 font-display text-[1.02rem] leading-tight sm:text-lg">{T.q2More}</span>
            </button>
          )}
        </motion.div>
      </motion.div>
    </div>
  )
}

/* ======================================================== Multi-select */
function MultiSelectStep({
  T,
  X,
  silver,
  selected,
  onToggle,
  onContinue,
  onSurprise,
}: {
  T: Dict
  X: X
  /** true si pidió traslados cortos (turismo silver): avisamos si dos municipios quedan lejos. */
  silver: boolean
  selected: string[]
  onToggle: (id: string) => void
  onContinue: () => void
  onSurprise: () => void
}) {
  const count = selected.length

  // Par de municipios elegidos más lejano entre sí (tiempo en carro estimado, lib/territorio.ts).
  let lejos: { a: string; b: string; min: number } | null = null
  if (silver) {
    for (let i = 0; i < selected.length; i++)
      for (let j = i + 1; j < selected.length; j++) {
        const m = traslado(selected[i]!, selected[j]!)?.min ?? 0
        if (m > MAX_TRASLADO_CORTO_MIN && (!lejos || m > lejos.min)) lejos = { a: selected[i]!, b: selected[j]!, min: m }
      }
  }
  const nombre = (id: string) => TERRITORIO_POR_SLUG[id]?.nombre ?? id

  return (
    <div className="mx-auto flex h-full w-full max-w-[760px] flex-col">
      <div className="mb-3 text-center">
        <h2 className="font-display text-2xl text-ink sm:text-3xl">{T.q4Title}</h2>
        <p className="mt-1 text-sm text-cloud/70">{T.q4Hint}</p>
        {silver && <p className="mt-0.5 text-[0.76rem] font-medium text-[#4F2370]">{X.muniCercaSilver}</p>}
      </div>

      {/* Grid con scroll interno propio */}
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {MUNICIPIOS.map(({ id, label, img, sub, altitud }) => {
            const active = selected.includes(id)
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggle(id)}
                aria-pressed={active}
                className={`flex min-h-[60px] cursor-pointer items-center gap-2.5 rounded-2xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] ${
                  active
                    ? 'border-accent bg-accent text-white shadow-md'
                    : 'border-black/[0.08] bg-white text-ink hover:border-accent/40 hover:shadow-sm'
                }`}
              >
                <span
                  className={`relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg transition ${
                    active ? 'bg-white/20 text-white' : 'bg-accent/10 text-accent'
                  }`}
                >
                  {img ? (
                    <Image src={img} alt="" fill sizes="44px" className="object-cover" />
                  ) : (
                    <MapPin className="h-4 w-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-[0.95rem] leading-tight">{label}</span>
                  <span className={`block truncate text-[0.66rem] leading-tight ${active ? 'text-white/85' : 'text-cloud/70'}`}>
                    {sub ? `${sub} · ` : ''}
                    {X.muniAltitud(altitud.toLocaleString(X.locale))}
                  </span>
                </span>
                {active && <Check className="h-4 w-4 shrink-0" strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Acciones fijas */}
      <div className="mt-3 shrink-0 space-y-2">
        <div className="min-h-4 text-center text-[0.74rem] font-semibold text-accent" aria-live="polite">
          {count > 0 ? T.selectedCount(count) : ''}
          {lejos && (
            <span className="mt-0.5 block font-medium text-[#7A4208]">
              <AlertTriangle className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
              {X.muniLejos(nombre(lejos.a), nombre(lejos.b), fmtMin(lejos.min))}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button
            type="button"
            onClick={onContinue}
            disabled={count === 0}
            className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-accent-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] disabled:cursor-not-allowed disabled:bg-cloud/25 disabled:text-white/70 disabled:shadow-none"
          >
            {T.continue} <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onSurprise}
            className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-accent/30 bg-white px-6 py-2.5 text-sm font-semibold text-accent transition hover:border-accent/60 hover:bg-accent/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            <Wand2 className="h-4 w-4" /> {T.surprise}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ============================================================== Result
   Llama a /api/plan con el perfil, muestra un estado de carga con etapas y luego
   renderiza el ITINERARIO REAL (fichas del catálogo esnatural.caldas.gov.co)
   como una FILA DE COLUMNAS POR DÍA, con navegación por día, resumen del viaje,
   sellos por módulo y —si viaja en turismo silver— marcas y justificación. El
   contenido del catálogo llega en español; la UI se traduce ES/EN. */
type FetchState =
  | { status: 'loading' }
  | { status: 'ok'; plan: PlanResponse }
  | { status: 'error' }

/** Recalcula n y el traslado de cada día tras mover o reordenar días (datos de lib/territorio.ts). */
function withTraslados(days: PlanDay[]): PlanDay[] {
  return days.map((d, i) => {
    const prev = days[i - 1]
    const tr = prev?.slug && d.slug && prev.slug !== d.slug ? traslado(prev.slug, d.slug) : null
    const l = d.logistica
    return {
      ...d,
      n: i + 1,
      logistica: l ? { ...l, traslado: tr && prev ? { desde: prev.municipio, min: tr.min, km: tr.km } : null } : l,
    }
  })
}

const swap = <T,>(arr: T[], i: number, j: number): T[] => {
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr
  const out = [...arr]
  ;[out[i], out[j]] = [out[j]!, out[i]!]
  return out
}

function Result({
  profile,
  onReset,
  reduce,
  lang,
  T,
  X,
  acomp,
  onAcomp,
  onAnunciar,
}: {
  profile: Profile
  onReset: () => void
  reduce: boolean
  lang: Lang
  T: Dict
  X: X
  acomp: Acompanante
  onAcomp: (a: Acompanante) => void
  /** Texto para la región aria-live del demo (se vacía al salir del resultado). */
  onAnunciar: (texto: string) => void
}) {
  const [state, setState] = useState<FetchState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  /* Copia editable del plan: el usuario puede agregar / cambiar / quitar / reordenar. */
  const [draft, setDraft] = useState<PlanResponse | null>(null)
  const [history, setHistory] = useState<PlanResponse[]>([])
  const [editing, setEditing] = useState(false)
  const [ruta, setRuta] = useState<string | null>(profile.ruta)
  const [regenN, setRegenN] = useState<number | null>(null)
  const [regenMsg, setRegenMsg] = useState<{ n: number; text: string } | null>(null)
  const [legend, setLegend] = useState(false)
  const [llevar, setLlevar] = useState(false)
  // "Por qué es apto": abierto en escritorio (columna lateral); en móvil, cerrado y al final, con un acceso directo arriba.
  const [porQueOpen, setPorQueOpen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches)
  const [activeDay, setActiveDay] = useState(1)
  const draftRef = useRef<PlanResponse | null>(null)
  draftRef.current = draft
  const editedRef = useRef(false)
  const attemptRef = useRef(-1)
  const rowRef = useRef<HTMLDivElement>(null)
  const approveRef = useRef<HTMLDivElement>(null)
  /* Plan guardado en el dispositivo: la firma del perfil dice a qué viaje pertenece. */
  const sig = firmaPerfil(profile)
  const restoredRef = useRef<Lang | null>(null)
  const [confirmRuta, setConfirmRuta] = useState(false)

  const silverOn = profile.compania === 'silver'
  const prefs: SilverPrefs | null = silverOn ? (profile.silver ?? SILVER_DEFAULT) : null

  /* Texto para compartir: se arma con el plan ACTUAL (incluye las ediciones). */
  const shareText = draft ? buildShareText(draft.days, draft.intro, lang) : ''
  /* Compartir por WhatsApp con enlace permanente al plan (TER-55). */
  const compartir = useCompartir({ plan: draft, lang, acompanante: acomp.on, nombreViajero: acomp.nombre })

  /* -------- Mutaciones del itinerario (con historial para deshacer) -------- */
  const commit = useCallback((fn: (p: PlanResponse) => PlanResponse) => {
    const prev = draftRef.current
    if (!prev) return
    editedRef.current = true
    setHistory((h) => [...h.slice(-9), prev])
    setDraft(fn(prev))
  }, [])
  const undo = useCallback(() => {
    setHistory((h) => {
      const last = h[h.length - 1]
      if (last) setDraft(last)
      return h.slice(0, -1)
    })
  }, [])

  const mutateDay = useCallback(
    (n: number, fn: (d: PlanDay) => PlanDay) => {
      commit((prev) => ({ ...prev, days: prev.days.map((d) => (d.n === n ? fn(d) : d)) }))
    },
    [commit],
  )

  const moveDay = useCallback(
    (n: number, dir: -1 | 1) => {
      commit((prev) => {
        const i = prev.days.findIndex((d) => d.n === n)
        return { ...prev, days: withTraslados(swap(prev.days, i, i + dir)) }
      })
    },
    [commit],
  )

  const dayEditor = useCallback(
    (n: number): DayEdit => ({
      removeItem: (sec, idx) =>
        mutateDay(n, (d) => ({ ...d, [sec]: (d[sec] ?? []).filter((_, i) => i !== idx) })),
      moveItem: (sec, idx, dir) => mutateDay(n, (d) => ({ ...d, [sec]: swap(d[sec] ?? [], idx, idx + dir) })),
      addItem: (sec, it) =>
        mutateDay(n, (d) => ({
          ...d,
          [sec]: [...(d[sec] ?? []), it],
          opciones: d.opciones
            ? { ...d.opciones, [sec]: d.opciones[sec].filter((o) => !it.link || o.link !== it.link) }
            : d.opciones,
        })),
      removeOperador: (idx) =>
        mutateDay(n, (d) => ({ ...d, operadores: (d.operadores ?? []).filter((_, i) => i !== idx) })),
      addOperador: (c) =>
        mutateDay(n, (d) => ({
          ...d,
          operadores: [...(d.operadores ?? []), c],
          opciones: d.opciones
            ? { ...d.opciones, operadores: d.opciones.operadores.filter((o) => o.negocio !== c.negocio) }
            : d.opciones,
        })),
    }),
    [mutateDay],
  )

  /* "Cambiar este día": pide al motor otras fichas para ese municipio, sin repetir ninguna del plan. */
  const regenDay = useCallback(
    async (day: PlanDay) => {
      const cur = draftRef.current
      if (!cur || !day.slug || regenN != null) return
      setRegenN(day.n)
      setRegenMsg(null)
      const excluir = cur.days
        .flatMap((d) => [...d.items, ...(d.comer ?? []), ...(d.dormir ?? [])])
        .map((i) => i.link)
        .filter(Boolean)
      try {
        const res = await fetch('/api/plan', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...profile, ruta: null, lang, regen: { slug: day.slug, n: day.n, excluir } }),
        })
        if (!res.ok) throw new Error(String(res.status))
        const resp = (await res.json()) as PlanResponse
        const nd = resp.days[0]
        if (!nd || nd.items.length === 0) {
          setRegenMsg({ n: day.n, text: X.regenVacio })
        } else {
          commit((prev) => ({
            ...prev,
            // Si el día se rearmó con la copia guardada del catálogo, se conserva el aviso.
            avisoCatalogo: resp.avisoCatalogo ?? prev.avisoCatalogo,
            days: prev.days.map((d) =>
              d.n === day.n
                ? {
                    ...d,
                    items: nd.items,
                    comer: nd.comer,
                    dormir: nd.dormir,
                    opciones: nd.opciones,
                    alertas: nd.alertas,
                    narrative: null,
                    logistica: nd.logistica ? { ...nd.logistica, traslado: d.logistica?.traslado ?? null } : d.logistica,
                  }
                : d,
            ),
          }))
        }
      } catch {
        setRegenMsg({ n: day.n, text: X.regenError })
      } finally {
        setRegenN(null)
      }
    },
    [profile, lang, regenN, commit, X],
  )

  useEffect(() => {
    // Si cambió el idioma después de editar (o de retomar un plan guardado), se conserva el trabajo del usuario.
    if ((editedRef.current || restoredRef.current === lang) && attemptRef.current === attempt) return
    // Al entrar: si hay un plan guardado de ESTE viaje, se retoma (con sus ediciones) en vez de pedirlo de nuevo.
    if (attemptRef.current === -1 && attempt === 0) {
      const g = leerPlan<PlanResponse>(sig)
      if (g && (g.edited || g.lang === lang)) {
        attemptRef.current = attempt
        editedRef.current = g.edited
        restoredRef.current = g.lang
        setRuta(g.ruta)
        setState({ status: 'ok', plan: g.draft })
        setDraft(g.draft)
        setHistory([])
        setEditing(false)
        setActiveDay(1)
        return
      }
    }
    attemptRef.current = attempt
    editedRef.current = false
    restoredRef.current = null
    let alive = true
    setState({ status: 'loading' })
    const ctrl = new AbortController()
    fetch('/api/plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...profile, ruta, lang }),
      signal: ctrl.signal,
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json() as Promise<PlanResponse>
      })
      .then((plan) => {
        if (alive) {
          setState({ status: 'ok', plan })
          setDraft(typeof structuredClone === 'function' ? structuredClone(plan) : JSON.parse(JSON.stringify(plan)))
          setHistory([])
          setEditing(false)
          setActiveDay(1)
        }
      })
      .catch((e) => {
        if (alive && (e as Error).name !== 'AbortError') setState({ status: 'error' })
      })
    return () => {
      alive = false
      ctrl.abort()
    }
    // profile es estable dentro de este paso; attempt fuerza reintento; lang
    // re-pide para actualizar la narrativa/notas al idioma elegido (salvo que haya ediciones).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, lang])

  /* Anuncio a lectores de pantalla: solo al cambiar de estado (cargando → listo / error), no con cada
     edición del plan. El resumen sale del plan recién recibido. */
  const estadoPlan = state.status
  const planRecibido = state.status === 'ok' ? state.plan : null
  useEffect(() => {
    if (estadoPlan === 'loading') onAnunciar(T.loading)
    else if (estadoPlan === 'ok' && planRecibido)
      onAnunciar(X.planListo(planRecibido.days.length, new Set(planRecibido.days.map((d) => d.municipio)).size))
    else onAnunciar('')
    // T y X cambian de identidad solo con el idioma, y entonces el plan se vuelve a pedir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estadoPlan, planRecibido])
  useEffect(() => () => onAnunciar(''), [onAnunciar])

  /* Guarda el plan (con sus ediciones) en este dispositivo, sin enviarlo a ningún servidor. */
  useEffect(() => {
    if (!draft) return
    const id = setTimeout(() => guardarPlan({ sig, lang, edited: editedRef.current, ruta, draft }), 400)
    return () => clearTimeout(id)
  }, [draft, ruta, lang, sig])
  useEffect(() => {
    // Si la pestaña pasa a segundo plano (otra app, una llamada), se guarda ya, sin esperar.
    const volcar = () => {
      const d = draftRef.current
      if (d) guardarPlan({ sig, lang, edited: editedRef.current, ruta, draft: d })
    }
    const alOcultar = () => {
      if (document.visibilityState === 'hidden') volcar()
    }
    window.addEventListener('pagehide', volcar)
    document.addEventListener('visibilitychange', alOcultar)
    return () => {
      window.removeEventListener('pagehide', volcar)
      document.removeEventListener('visibilitychange', alOcultar)
    }
  }, [sig, lang, ruta])

  /* Quitar la ruta arma un plan nuevo: si hay cambios hechos, primero se pide confirmación. */
  const quitarRuta = () => {
    setRuta(null)
    setAttempt((a) => a + 1)
  }

  /* Día activo según lo que se ve en la fila horizontal (para resaltar la pestaña). */
  const nDays = draft?.days.length ?? 0
  useEffect(() => {
    const row = rowRef.current
    if (!row || nDays === 0 || typeof IntersectionObserver === 'undefined') return
    const visibles = new Set<number>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const n = Number((e.target as HTMLElement).dataset.day)
          if (e.isIntersecting) visibles.add(n)
          else visibles.delete(n)
        }
        if (visibles.size) setActiveDay(Math.min(...visibles))
      },
      { root: row, threshold: 0.6 },
    )
    row.querySelectorAll('[data-day]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [nDays, editing])

  const goDay = (n: number) => {
    setActiveDay(n)
    document.getElementById(`day-col-${n}`)?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      inline: 'start',
      block: 'nearest',
    })
  }

  const interesLabels = INTERESES.filter((it) =>
    (draft ? draft.usedInterests : profile.intereses).includes(it.id),
  )
  const rutaObj = ruta ? RUTA_POR_ID[ruta] : undefined
  const fichas = draft ? draft.days.flatMap(fichasDelDia) : []
  const res = resumenSellos(fichas)
  const nActs = draft ? draft.days.reduce((a, d) => a + d.items.length, 0) : 0
  const nMunis = draft ? new Set(draft.days.map((d) => d.slug ?? d.municipio)).size : 0

  const pill = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold'

  return (
    <LeyendaProvider open={() => setLegend(true)}>
      <ConfirmarDialogo
        open={confirmRuta}
        titulo={X.confirmRutaTitulo}
        texto={X.confirmRutaTexto}
        si={X.confirmRutaSi}
        no={X.confirmRutaNo}
        cerrar={X.cerrar}
        onSi={() => {
          setConfirmRuta(false)
          quitarRuta()
        }}
        onNo={() => setConfirmRuta(false)}
      />
      <div className="flex h-full min-h-0 flex-col">
        {/* Encabezado compacto + resumen fijo del viaje */}
        <div className="mb-2 shrink-0 text-center">
          <div className="flex items-center justify-center gap-2">
            <motion.span
              initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="hidden h-9 w-9 place-items-center rounded-full bg-accent text-white shadow-md sm:grid"
            >
              <MapPin className="h-4.5 w-4.5" strokeWidth={2.4} />
            </motion.span>
            <h2 className="font-display text-lg text-ink sm:text-2xl">{T.itTitle}</h2>
          </div>
          {state.status === 'ok' && draft ? (
            <ul className="mx-auto mt-1.5 flex max-w-[860px] flex-wrap items-center justify-center gap-1.5" aria-label={T.itTitle}>
              <li className={`${pill} bg-black/[0.05] text-ink`}><CalendarDays className="h-3 w-3" aria-hidden />{X.resumenDias(draft.days.length)}</li>
              <li className={`${pill} bg-black/[0.05] text-ink`}><MapPin className="h-3 w-3" aria-hidden />{X.resumenMunis(nMunis)}</li>
              <li className={`${pill} bg-black/[0.05] text-ink`}><Compass className="h-3 w-3" aria-hidden />{X.resumenActs(nActs)}</li>
              {silverOn && (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setPorQueOpen(true)
                      requestAnimationFrame(() => document.getElementById('silver-panel')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }))
                    }}
                    title={X.porQueTitulo}
                    className={`${pill} min-h-[26px] cursor-pointer bg-[#8A3FC0]/12 text-[#4F2370] transition hover:bg-[#8A3FC0]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
                  >
                    <Sofa className="h-3 w-3" aria-hidden />{X.silverChip}
                  </button>
                </li>
              )}
              {rutaObj && (
                <li className={`${pill} bg-sun/25 text-[#5C4600]`}>
                  <RouteIcon className="h-3 w-3" aria-hidden />
                  {X.rutaChip(rutaObj.nombre[lang])}
                  <button
                    type="button"
                    onClick={() => (editedRef.current ? setConfirmRuta(true) : quitarRuta())}
                    aria-label={X.rutaQuitar}
                    title={X.rutaQuitar}
                    className="ml-0.5 grid h-5 w-5 cursor-pointer place-items-center rounded-full hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </li>
              )}
              {interesLabels.map((it) => {
                const Ic = it.icon
                return (
                  <li key={it.id} className={`${pill} bg-accent/[0.08] text-accent-hover`} title={it.label[lang]}>
                    <Ic className="h-3 w-3" aria-hidden />
                    <span className="sr-only sm:not-sr-only">{it.label[lang]}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mx-auto mt-1 max-w-[52ch] text-[0.78rem] leading-snug text-cloud/70">
              {T.itSub(profile.dias != null ? String(profile.dias) : '—')}
            </p>
          )}
        </div>

        {/* Cuerpo: columnas por día + mapa + acciones */}
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          {state.status === 'loading' && (
            <CargandoPanel reduce={reduce} X={X} lang={lang} intereses={profile.intereses} silver={silverOn} label={T.loading} />
          )}

          {state.status === 'error' && (
            <div className="grid h-full place-items-center text-center">
              <div role="alert">
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-rose-100 text-rose-700">
                  <AlertTriangle className="h-7 w-7" aria-hidden />
                </div>
                <p className="font-display text-lg text-ink">{T.errTitle}</p>
                <p className="mx-auto mt-1 max-w-[38ch] text-[0.82rem] text-cloud/70">{T.errBody}</p>
                <button
                  type="button"
                  onClick={() => setAttempt((a) => a + 1)}
                  className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
                >
                  <RotateCcw className="h-4 w-4" /> {T.retry}
                </button>
              </div>
            </div>
          )}

          {state.status === 'ok' && draft && (
            <div className="flex flex-col gap-3 pb-1 lg:grid lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:items-start lg:gap-4">
             {/* Columna lateral (escritorio) / bloque inicial (móvil): resumen, silver, sellos, impacto */}
             <aside id="resumen-plan" className="order-2 space-y-3 lg:order-1 lg:sticky lg:top-0 lg:max-h-[74vh] lg:overflow-y-auto lg:pr-1">
              {draft.intro && (
                <p className="rounded-xl bg-accent/[0.05] px-3.5 py-2.5 text-[0.88rem] leading-snug text-ink/85">
                  {draft.intro}
                </p>
              )}

              {/* Turismo silver: por qué este plan es apto */}
              {prefs && <SilverPorQue plan={draft} prefs={prefs} X={X} lang={lang} open={porQueOpen} onToggle={() => setPorQueOpen((v) => !v)} />}

              {/* Sellos: resumen honesto del plan + leyenda */}
              <section className="rounded-xl border border-accent/20 bg-accent/[0.04] px-3.5 py-2.5" aria-label={T.sellosLink}>
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
                    <ShieldCheck className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <ResumenSellosLinea res={res} X={X} />
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.74rem] font-semibold">
                      <a href="/confianza" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[28px] items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover">
                        {T.sellosLink} <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                      <a href="/verificar/DEMO-FINCA" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[28px] items-center gap-1 text-accent underline underline-offset-2 hover:text-accent-hover">
                        {X.leyendaEjemplo} <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    </div>
                  </div>
                </div>
              </section>

              {draft.impacto && <ImpactoPanel impacto={draft.impacto} T={T} />}

              {draft.avisoCatalogo && (
                <p role="status" className="flex items-start gap-1.5 rounded-xl border border-[#E8871E]/30 bg-[#E8871E]/[0.08] px-3 py-2 text-[0.78rem] leading-snug text-[#6B3A08]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {draft.avisoCatalogo}
                </p>
              )}
              {draft.note && (
                <p className="rounded-xl border border-accent/15 bg-accent/[0.05] px-3 py-2 text-[0.8rem] leading-snug text-cloud/80">
                  {draft.note}
                </p>
              )}
              {draft.avisosSilver?.includes('movilidad-relajada') && prefs && (
                <p className="flex items-start gap-1.5 rounded-xl border border-[#E8871E]/30 bg-[#E8871E]/[0.08] px-3 py-2 text-[0.78rem] leading-snug text-[#6B3A08]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {X.avisoMovRelajada}
                </p>
              )}
              {draft.avisosSilver?.includes('traslado-largo') && (
                <p className="flex items-start gap-1.5 rounded-xl border border-[#E8871E]/30 bg-[#E8871E]/[0.08] px-3 py-2 text-[0.78rem] leading-snug text-[#6B3A08]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {X.avisoTrasladoLargo(MAX_TRASLADO_CORTO_MIN)}
                </p>
              )}
             </aside>

             <div className="order-1 min-w-0 space-y-3 lg:order-2">
              <ConfianzaResumen
                plan={draft}
                prefs={prefs}
                X={X}
                onLeyenda={() => setLegend(true)}
                onPorQue={() => {
                  setPorQueOpen(true)
                  requestAnimationFrame(() => document.getElementById('silver-panel')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }))
                }}
              />

              {editing && (
                <p className="rounded-xl border border-accent/25 bg-white px-3 py-2 text-[0.78rem] leading-snug text-cloud/80" role="status">
                  <Pencil className="mr-1 inline h-3.5 w-3.5 text-accent" aria-hidden /> {T.editHintCambios}
                </p>
              )}

              {/* Navegación por día */}
              {draft.days.length > 1 && (
                <nav aria-label={X.navDias} className="sticky top-0 z-10 -mx-1 bg-[#FBFAF6]/95 px-1 py-1 backdrop-blur">
                  <ul className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                    {draft.days.map((d) => {
                      const on = activeDay === d.n
                      return (
                        <li key={d.n} className="shrink-0">
                          <button
                            type="button"
                            onClick={() => goDay(d.n)}
                            aria-current={on ? 'true' : undefined}
                            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-[0.78rem] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                              on ? 'border-accent bg-accent text-white shadow-sm' : 'border-black/[0.1] bg-white text-ink hover:border-accent/40'
                            }`}
                          >
                            {X.navDiaCorto(d.n, d.municipio)}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </nav>
              )}

              {/* Fila horizontal de columnas por día */}
              <div className="relative">
                <div
                  ref={rowRef}
                  className={`flex snap-x gap-3 overflow-x-auto overflow-y-hidden pb-2 ${
                    editing ? 'lg:h-[min(74vh,720px)]' : 'lg:h-[min(66vh,620px)]'
                  }`}
                >
                  {draft.days.map((day, di) => (
                    <DayColumn
                      key={`${day.n}-${day.municipio}`}
                      day={day}
                      index={di}
                      total={draft.days.length}
                      reduce={reduce}
                      T={T}
                      X={X}
                      lang={lang}
                      silver={prefs}
                      intereses={draft.usedInterests}
                      edit={editing ? dayEditor(day.n) : null}
                      regenerating={regenN === day.n}
                      regenMsg={regenMsg?.n === day.n ? regenMsg.text : null}
                      onRegen={() => regenDay(day)}
                      onMove={(dir) => moveDay(day.n, dir)}
                    />
                  ))}
                </div>
                {draft.days.length > 2 && (
                  <div
                    aria-hidden
                    className="pointer-events-none absolute bottom-2 right-0 top-0 w-12 bg-gradient-to-l from-[#FBFAF6] to-transparent"
                  />
                )}
              </div>

              {draft.days.length > 2 && (
                <p className="flex items-center justify-center gap-1 text-[0.72rem] font-medium text-cloud/70">
                  {T.swipeDays} <ChevronRight className="h-3.5 w-3.5" />
                </p>
              )}

              {/* Mapa de la ruta, a todo el ancho */}
              {draft.mapsEmbedUrl && (
                <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white">
                  <div className="flex items-center justify-between gap-2 bg-accent/[0.05] px-3.5 py-2">
                    <p className="flex items-center gap-1.5 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-accent">
                      <Map className="h-3.5 w-3.5" /> {T.mapTitle}
                    </p>
                    <p className="truncate text-[0.7rem] text-cloud/70">{T.mapHint}</p>
                  </div>
                  <iframe
                    src={draft.mapsEmbedUrl}
                    title={T.mapTitle}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="block h-56 w-full border-0 sm:h-72"
                  />
                </div>
              )}

              {/* Compartir: WhatsApp primero (TER-55) */}
              <div className="space-y-3">
                {acomp.on ? (
                  <div className="rounded-2xl border border-trust/25 bg-trust-tint px-4 py-4">
                    <p className="flex items-start gap-2 text-base font-semibold text-ink">
                      <Users className="mt-0.5 h-5 w-5 shrink-0 text-trust" aria-hidden /> {X.acompTitulo}
                    </p>
                    <label htmlFor="acomp-nombre" className="mt-3 block text-base font-semibold text-ink">
                      {X.acompNombre}
                    </label>
                    <p id="acomp-nombre-ayuda" className="mt-0.5 text-sm text-cloud/80">
                      {X.acompNombreAyuda}
                    </p>
                    <input
                      id="acomp-nombre"
                      type="text"
                      autoComplete="off"
                      maxLength={30}
                      value={acomp.nombre}
                      onChange={(e) => onAcomp({ on: true, nombre: e.target.value })}
                      aria-describedby="acomp-nombre-ayuda"
                      className="mt-1.5 h-[3.25rem] w-full rounded-xl border-2 border-black/[0.2] bg-white px-4 text-base text-ink outline-none transition focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
                    />
                    <button
                      type="button"
                      onClick={() => onAcomp({ on: false, nombre: '' })}
                      className="mt-1.5 inline-flex min-h-[2.75rem] cursor-pointer items-center text-[0.95rem] font-semibold text-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {X.acompSalir}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAcomp({ on: true, nombre: '' })}
                    className="inline-flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center gap-1.5 text-center text-[0.95rem] text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Users className="h-4 w-4 shrink-0 text-trust" aria-hidden />
                    <span>
                      {X.acompEntrar} <b className="text-trust underline underline-offset-4">{X.acompEntrarBoton}</b>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={compartir.enviarWhatsApp}
                  disabled={compartir.estado === 'preparando'}
                  className="inline-flex min-h-[3.5rem] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#1B7F43] px-6 py-3.5 text-[1.05rem] font-semibold text-white shadow-md transition hover:brightness-95 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F43] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
                >
                  {compartir.estado === 'preparando' ? (
                    <LoaderCircle className="h-6 w-6 animate-spin" aria-hidden />
                  ) : (
                    <MessageCircle className="h-6 w-6" aria-hidden />
                  )}
                  {compartir.estado === 'preparando'
                    ? X.compartirPreparando
                    : acomp.on
                      ? X.compartirWhatsAppOtro
                      : X.compartirWhatsApp}
                </button>
                <p className="text-center text-sm text-cloud/80">{X.compartirAyuda}</p>
                <div role="status" aria-live="polite">
                  {/* El botón «Copiar enlace» cambia de texto al copiar, pero eso no se anuncia: lo dice esta región. */}
                  {compartir.copiado !== 'no' && (
                    <p className="sr-only">{compartir.copiado === 'si' ? X.enlaceCopiado : X.enlaceError}</p>
                  )}
                  {compartir.sinEnlace && (
                    <p className="flex items-start gap-1.5 rounded-xl bg-sun/[0.16] px-3 py-2 text-sm text-[#5C4600]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {X.compartirSinEnlace}
                    </p>
                  )}
                </div>

                {/* Acciones secundarias, juntas */}
                <div role="group" aria-label={X.otrasFormas} className="rounded-2xl border border-black/[0.08] bg-white px-3 py-3">
                  <p className="px-1 pb-2 text-sm font-semibold text-cloud/85">{X.otrasFormas}</p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => setLlevar(true)}
                      className="inline-flex min-h-[3rem] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-trust/40 bg-white px-3 py-2.5 text-[0.9rem] font-semibold text-trust transition hover:bg-trust-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                    >
                      <Printer className="h-4 w-4 shrink-0" aria-hidden /> {X.guardarCelular}
                    </button>
                    <button
                      type="button"
                      onClick={compartir.copiarEnlace}
                      disabled={compartir.estado === 'preparando'}
                      className="inline-flex min-h-[3rem] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-accent/30 bg-white px-3 py-2.5 text-[0.9rem] font-semibold text-accent transition hover:bg-accent/[0.05] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      {compartir.copiado === 'si' ? <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden /> : <Copy className="h-4 w-4 shrink-0" aria-hidden />}
                      {compartir.copiado === 'si' ? X.enlaceCopiado : compartir.copiado === 'error' ? X.enlaceError : X.copiarEnlace}
                    </button>
                    <a
                      href={draft.mapsAllUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[3rem] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-3 py-2.5 text-[0.9rem] font-semibold text-ink transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Map className="h-4 w-4 shrink-0" aria-hidden /> {T.mapsAll}
                    </a>
                  </div>
                </div>

                <AyudaHumana lang={lang} />
              </div>

              {/* Aprobar y recibir por correo (con calendario opcional) */}
              <div ref={approveRef} id="aprobar" className="scroll-mt-2">
                <EnvioPlan
                  plan={{ ...draft, shareText }}
                  lang={lang}
                  T={T}
                  X={X}
                  openLabel={X.llevarBoton}
                  onOpenPlan={() => setLlevar(true)}
                  onWhatsApp={compartir.enviarWhatsApp}
                />
              </div>

              <button
                type="button"
                onClick={onReset}
                className="mx-auto mt-1 inline-flex min-h-[44px] w-full max-w-[420px] cursor-pointer items-center justify-center gap-2 rounded-full border border-accent/30 bg-white px-6 py-3 text-base font-semibold text-accent transition hover:bg-accent/[0.05] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                <RotateCcw className="h-4 w-4" /> {T.startOver}
              </button>
              <Atribucion lang={lang} className="pb-1 text-center sm:hidden" />
             </div>
            </div>
          )}
        </div>

        {/* Barra de acciones fija: editar / deshacer / aprobar */}
        {state.status === 'ok' && draft && (
          <div className="mt-2 flex shrink-0 items-center gap-2 border-t border-black/[0.06] pt-2">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-pressed={editing}
              className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[0.84rem] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] ${
                editing ? 'bg-accent text-white hover:bg-accent-hover' : 'border border-accent/30 bg-white text-accent hover:bg-accent/[0.06]'
              }`}
            >
              {editing ? <Check className="h-4 w-4" strokeWidth={3} /> : <Pencil className="h-4 w-4" />}
              {editing ? T.editDone : T.editItinerary}
            </button>
            {history.length > 0 && (
              <button
                type="button"
                onClick={undo}
                aria-label={X.deshacer}
                title={X.deshacer}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3 text-[0.84rem] font-semibold text-ink transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Undo2 className="h-4 w-4" /> <span className="hidden sm:inline">{X.deshacer}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => approveRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })}
              className="ml-auto inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-accent px-5 py-2 text-[0.88rem] font-semibold text-white shadow-md transition hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
            >
              <Mail className="h-4 w-4 shrink-0" /> <span className="truncate max-sm:hidden">{X.aprobar}</span><span className="sm:hidden">{X.aprobarCorto}</span>
            </button>
          </div>
        )}

        {llevar && draft && (
          <PlanParaLlevar
            plan={{ ...draft, shareText }}
            lang={lang}
            X={X}
            prefs={prefs}
            T={{ eat: T.eatTitle, stay: T.stayTitle, act: T.activitiesTitle, dish: T.typicalDish, ops: T.operatorsTitle, dir: T.sismoTitle }}
            onClose={() => setLlevar(false)}
          />
        )}
        <SellosLeyenda open={legend} onClose={() => setLegend(false)} res={res} X={X} lang={lang} />
      </div>
    </LeyendaProvider>
  )
}

/* Estado de carga: etapas con barra de progreso y un consejo útil mientras llega el plan. */
function CargandoPanel({
  reduce, X, lang, intereses, silver, label,
}: {
  reduce: boolean
  X: X
  lang: Lang
  intereses: string[]
  silver: boolean
  label: string
}) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((v) => v + 1), 1500)
    return () => clearInterval(id)
  }, [])
  const tips = consejosCarga(intereses, silver)
  const stage = Math.min(i, X.cargaEtapas.length - 1)
  const tip = tips[Math.floor(i / 3) % tips.length]!
  return (
    <div className="space-y-3">
      {/* Solo visual: las etapas y consejos cambian cada 1,5 s y un lector los leería sin parar.
          El aviso hablado es único (región aria-live del demo) y el esqueleto trae su texto fijo. */}
      <div aria-hidden className="mx-auto max-w-[560px] rounded-2xl border border-accent/20 bg-white px-4 py-3 text-center">
        <p className="flex items-center justify-center gap-2 text-[0.9rem] font-semibold text-accent">
          <Loader2 className={`h-4 w-4 ${reduce ? '' : 'animate-spin'}`} aria-hidden /> {X.cargaEtapas[stage]}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.08]" aria-hidden>
          <motion.div
            className="h-full rounded-full bg-accent"
            initial={false}
            animate={{ width: `${((stage + 1) / X.cargaEtapas.length) * 92}%` }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
          />
        </div>
        <p className="mt-2.5 flex items-start justify-center gap-1.5 text-left text-[0.8rem] leading-snug text-cloud/80">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B38600]" aria-hidden />
          <span>
            <span className="font-semibold text-ink">{X.cargaConsejo}:</span> {tip[lang]}{' '}
            <span className="text-[0.68rem] italic text-cloud/70">({X.consejoRotulo})</span>
          </span>
        </p>
      </div>
      <ItinerarySkeleton reduce={reduce} label={label} />
    </div>
  )
}

/* ------------------------------------------------------- Columna de un día */
function DayColumn({
  day,
  index,
  total,
  reduce,
  T,
  X,
  lang,
  silver,
  intereses,
  edit,
  regenerating,
  regenMsg,
  onRegen,
  onMove,
}: {
  day: PlanDay
  index: number
  total: number
  reduce: boolean
  T: Dict
  X: X
  lang: Lang
  silver: SilverPrefs | null
  intereses: string[]
  edit: DayEdit | null
  regenerating: boolean
  regenMsg: string | null
  onRegen: () => void
  onMove: (dir: -1 | 1) => void
}) {
  const tip = consejoDia({ intereses, silver: !!silver, index })
  const resDia = resumenSellos(fichasDelDia(day))
  const iconBtn =
    'grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.1] bg-white text-cloud transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
  return (
    <motion.article
      id={`day-col-${day.n}`}
      data-day={day.n}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: reduce ? 0 : index * 0.06, ease: EASE_OUT }}
      aria-label={`${T.dayLabel} ${day.n}: ${day.municipio}`}
      className={`flex w-[88vw] max-w-[350px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-white shadow-sm sm:w-[330px] lg:h-full ${
        edit ? 'border-accent/40 ring-1 ring-accent/20' : 'border-black/[0.07]'
      }`}
    >
      {/* Cabecera del día */}
      <header className="shrink-0 border-b border-black/[0.06] bg-accent/[0.06] px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="tnum grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent font-display text-lg font-bold leading-none text-white">
            {day.n}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-cloud/70">
              {T.dayLabel} {day.n}
            </p>
            <h3 className="truncate font-display text-[1.05rem] leading-tight text-ink">{day.municipio}</h3>
          </div>
          {edit && (
            <>
              <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`${X.moverIzq}: ${day.municipio}`} title={X.moverIzq} className={iconBtn}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`${X.moverDer}: ${day.municipio}`} title={X.moverDer} className={iconBtn}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
          {day.slug && (
            <button
              type="button"
              onClick={onRegen}
              disabled={regenerating}
              aria-label={`${X.regenerar}: ${day.municipio}`}
              title={X.regenerar}
              className={iconBtn}
            >
              <RefreshCw className={`h-4 w-4 ${regenerating ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {day.subregion && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[0.68rem] font-semibold text-accent ring-1 ring-accent/20">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate" title={day.subregion}>
                <span className="sr-only">{T.regionLabel}: </span>
                {day.subregion}
              </span>
            </span>
          )}
          {day.impacto && day.impacto.comerciosAfectados > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-magenta/[0.08] px-2.5 py-0.5 text-[0.68rem] font-semibold text-[#A3125F] ring-1 ring-magenta/20">
              <HeartHandshake className="h-3 w-3 shrink-0" aria-hidden />
              {T.dayAfectados(day.impacto.comerciosAfectados)}
              {day.impacto.indice != null && <span> · {day.impacto.indice}</span>}
            </span>
          )}
        </div>
        {regenerating && (
          <p role="status" className="mt-1.5 text-[0.72rem] font-medium text-accent">{X.regenerando}</p>
        )}
        {regenMsg && <p role="alert" className="mt-1.5 text-[0.72rem] font-medium text-[#7A4208]">{regenMsg}</p>}
      </header>

      {/* Cuerpo con scroll propio: la fila de columnas queda siempre alineada */}
      <div className="min-h-0 flex-1 lg:overflow-y-auto">
      {/* Logística con fuente: traslado, altitud, cercanía */}
      <DayLogistica day={day} X={X} silver={!!silver} />

      {/* Avisos de seguridad con fuente (p. ej. volcán Nevado del Ruiz, SGC) */}
      {day.alertas && day.alertas.length > 0 && (
        <div className="shrink-0 space-y-1.5 border-b border-black/[0.06] bg-[#E8871E]/[0.10] px-3.5 py-2">
          {day.alertas.map((a) => (
            <div key={a.titulo} className="flex items-start gap-2">
              <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A5510]" aria-hidden />
              <p className="text-[0.72rem] leading-snug text-[#6B3A08]">
                <span className="font-bold">{a.titulo}.</span> {a.texto}{' '}
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  {T.alertaFuente}: SGC · {a.fecha}
                </a>{' '}
                <span className="opacity-80">({a.enVivo ? T.alertaEnVivo : T.alertaRespaldo})</span>
              </p>
            </div>
          ))}
        </div>
      )}

        {day.narrative && (
          <p className="px-3.5 pb-1 pt-2.5 text-[0.8rem] leading-snug text-cloud/80">{day.narrative}</p>
        )}

        <ColSection icon={Compass} title={T.activitiesTitle} tone="green">
          {day.items.length === 0 && !edit ? (
            <div className="px-3.5 py-3 text-center">
              <p className="font-display text-[0.95rem] text-ink">{X.vacioTitulo}</p>
              <p className="mt-1 text-[0.78rem] leading-snug text-cloud/75">{X.vacioTexto}</p>
              {day.slug && (
                <button
                  type="button"
                  onClick={onRegen}
                  disabled={regenerating}
                  className="mt-2 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-accent/30 bg-white px-4 py-1.5 text-[0.78rem] font-semibold text-accent transition hover:bg-accent/[0.06] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> {X.regenerar}
                </button>
              )}
            </div>
          ) : (
            <ItemRows
              items={day.items}
              T={T}
              X={X}
              lang={lang}
              silverMarks={!!silver}
              pausaDespuesDe={silver?.pausas && day.items.length >= 2 ? 0 : undefined}
              onRemove={edit ? (i) => edit.removeItem('items', i) : undefined}
              onMove={edit ? (i, dir) => edit.moveItem('items', i, dir) : undefined}
            />
          )}
          {edit && (
            <AddPanel
              options={day.opciones?.items ?? []}
              sec="items"
              onAdd={(it) => edit.addItem('items', it)}
              T={T}
            />
          )}
        </ColSection>

        {/* Consejo editorial de Adisoft (sugerencia, no dato verificado) */}
        {tip && (
          <div className="mx-3 my-2 flex gap-2 rounded-xl bg-sun/[0.14] px-2.5 py-2">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A6A00]" aria-hidden />
            <p className="text-[0.74rem] leading-snug text-[#4F3C00]">
              <span className="font-bold">{X.consejoDia}</span>{' '}
              <span className="text-[0.64rem] italic text-[#6B5000]">({X.sugerencia})</span>
              <span className="block">{tip[lang]}</span>
            </p>
          </div>
        )}

        {/* Plato típico del municipio (dato curado, imagen de referencia) */}
        {day.plato && (
          <ColSection icon={ChefHat} title={T.typicalDish} tone="sun">
            <div className="flex gap-3 px-3.5 py-2.5">
              {day.plato.foto && (
                <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/[0.05]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={day.plato.foto}
                    alt={day.plato.plato}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </span>
              )}
              <div className="min-w-0">
                <p className="font-display text-[0.92rem] leading-tight text-ink">{day.plato.plato}</p>
                <p className="mt-0.5 text-[0.76rem] leading-snug text-cloud/75">{day.plato.nota}</p>
                {day.plato.foto && (
                  <p className="mt-1 text-[0.66rem] italic text-cloud/70">{T.dishPhotoRef}</p>
                )}
              </div>
            </div>
          </ColSection>
        )}

        {/* Fichas reales de Gastronomía y Alojamiento del catálogo */}
        {((day.comer && day.comer.length > 0) || edit) && (
          <ColSection icon={UtensilsCrossed} title={T.eatTitle} tone="orange">
            <ItemRows
              items={day.comer ?? []}
              T={T}
              X={X}
              lang={lang}
              onRemove={edit ? (i) => edit.removeItem('comer', i) : undefined}
              onMove={edit ? (i, dir) => edit.moveItem('comer', i, dir) : undefined}
            />
            {edit && (
              <AddPanel
                options={day.opciones?.comer ?? []}
                sec="comer"
                onAdd={(it) => edit.addItem('comer', it)}
                T={T}
              />
            )}
          </ColSection>
        )}
        {((day.dormir && day.dormir.length > 0) || edit) && (
          <ColSection icon={BedDouble} title={T.stayTitle} tone="blue">
            <ItemRows
              items={day.dormir ?? []}
              T={T}
              X={X}
              lang={lang}
              onRemove={edit ? (i) => edit.removeItem('dormir', i) : undefined}
              onMove={edit ? (i, dir) => edit.moveItem('dormir', i, dir) : undefined}
            />
            {edit && (
              <AddPanel
                options={day.opciones?.dormir ?? []}
                sec="dormir"
                onAdd={(it) => edit.addItem('dormir', it)}
                T={T}
              />
            )}
          </ColSection>
        )}

        {/* Operadores de turismo afectados — en la misma línea del itinerario */}
        {((day.operadores && day.operadores.length > 0) || edit) && (
          <OperadoresSection
            operadores={day.operadores ?? []}
            opciones={day.opciones?.operadores ?? []}
            T={T}
            X={X}
            lang={lang}
            edit={edit}
          />
        )}

        {/* Directorio "Es natural ayudar a Caldas" (comercios del sismo) */}
        {day.comercios && day.comercios.length > 0 && (
          <SismoBlock comercios={day.comercios} T={T} X={X} lang={lang} />
        )}
      </div>

      {/* Resumen de sellos del día (siempre visible, con los números reales) */}
      <footer className="shrink-0 border-t border-black/[0.06] bg-black/[0.025] px-3.5 py-1.5">
        <ResumenSellosLinea res={resDia} X={X} compact />
      </footer>
    </motion.article>
  )
}

/* Panel para agregar una ficha a una sección del día: del catálogo (opciones que
   el motor ya trajo, sin conexión) o escrita a mano por el usuario. */
function AddPanel({
  options,
  sec,
  onAdd,
  T,
}: {
  options: PlanItem[]
  sec: EditSection
  onAdd: (it: PlanItem) => void
  T: Dict
}) {
  const [open, setOpen] = useState<null | 'catalogo' | 'mano'>(null)
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState('')
  const [lugar, setLugar] = useState('')

  const kindFor: PlanItem['kind'] =
    sec === 'comer' ? 'gastronomia' : sec === 'dormir' ? 'alojamiento' : 'experiencia'

  const submitCustom = () => {
    const title = nombre.trim()
    if (!title) return
    onAdd({
      title,
      tipo: tipo.trim() || T.customBadge,
      link: '',
      image: null,
      mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${lugar} Caldas Colombia`)}`,
      kind: kindFor,
      lugar: lugar.trim() || '—',
      lat: null,
      lng: null,
      dificultad: null,
      duracion: null,
      rating: null,
      tel: null,
      whatsapp: null,
      web: null,
      desc: null,
      origen: 'personalizado',
    })
    setNombre('')
    setTipo('')
    setLugar('')
    setOpen(null)
  }

  return (
    <div className="border-t border-dashed border-accent/25 bg-accent/[0.03] px-3 py-2">
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(open === 'catalogo' ? null : 'catalogo')}
          className="inline-flex min-h-[32px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border border-accent/30 bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-accent transition hover:bg-accent/[0.06]"
        >
          <Plus className="h-3.5 w-3.5" /> {T.addFromCatalog}
        </button>
        <button
          type="button"
          onClick={() => setOpen(open === 'mano' ? null : 'mano')}
          className="inline-flex min-h-[32px] flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border border-accent/30 bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-accent transition hover:bg-accent/[0.06]"
        >
          <Pencil className="h-3.5 w-3.5" /> {T.addByHand}
        </button>
      </div>

      {open === 'catalogo' && (
        <div className="mt-2 space-y-1">
          {options.length === 0 ? (
            <p className="px-1 py-1 text-[0.7rem] text-cloud/70">{T.noMoreOptions}</p>
          ) : (
            options.map((o, i) => (
              <button
                key={`${o.link}-${i}`}
                type="button"
                onClick={() => onAdd(o)}
                className="flex w-full items-start gap-1.5 rounded-lg border border-black/[0.06] bg-white px-2 py-1.5 text-left transition hover:border-accent/40 hover:bg-accent/[0.04]"
              >
                <Plus className="mt-[2px] h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="min-w-0">
                  <span className="block truncate text-[0.78rem] font-semibold text-ink">{o.title}</span>
                  <span className="block truncate text-[0.66rem] text-cloud/70">
                    {o.tipo}
                    {o.lugar ? ` · ${o.lugar}` : ''}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {open === 'mano' && (
        <div className="mt-2 space-y-1.5">
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder={T.fieldName}
            className="w-full rounded-lg border border-black/[0.12] bg-white px-2.5 py-1.5 text-[0.78rem] text-ink outline-none focus:border-accent"
          />
          <input
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            placeholder={T.fieldType}
            className="w-full rounded-lg border border-black/[0.12] bg-white px-2.5 py-1.5 text-[0.78rem] text-ink outline-none focus:border-accent"
          />
          <input
            value={lugar}
            onChange={(e) => setLugar(e.target.value)}
            placeholder={T.fieldPlace}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submitCustom()
              }
            }}
            className="w-full rounded-lg border border-black/[0.12] bg-white px-2.5 py-1.5 text-[0.78rem] text-ink outline-none focus:border-accent"
          />
          <button
            type="button"
            onClick={submitCustom}
            disabled={!nombre.trim()}
            className="inline-flex min-h-[32px] w-full cursor-pointer items-center justify-center gap-1 rounded-full bg-accent px-3 py-1 text-[0.74rem] font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" /> {T.addConfirm}
          </button>
        </div>
      )}
    </div>
  )
}

/* Operadores de turismo del municipio afectados por el sismo (directorio público).
   Se muestran dentro de la columna del día — en la misma línea del itinerario. */
function OperadoresSection({
  operadores,
  opciones,
  T,
  X,
  lang,
  edit,
}: {
  operadores: PlanComercio[]
  opciones: PlanComercio[]
  T: Dict
  X: X
  lang: Lang
  edit: DayEdit | null
}) {
  const [openAdd, setOpenAdd] = useState(false)
  const iconFor = (c: string) =>
    c.startsWith('tel:') ? Phone : /wa\.me|whatsapp/i.test(c) ? MessageCircle : c.includes('instagram.com') ? Store : Globe

  return (
    <section className="border-t border-black/[0.06] bg-[#6C3A8E]/[0.06]">
      <h4 className="flex items-center gap-1.5 px-3.5 pt-2.5 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-[#6C3A8E]">
        <Briefcase className="h-3.5 w-3.5 shrink-0" /> {T.operatorsTitle}
      </h4>
      <p className="px-3.5 pt-0.5 text-[0.72rem] leading-snug text-cloud/70">{T.operatorsHelp}</p>
      <ul className="space-y-1.5 px-3.5 py-2.5">
        {operadores.length === 0 && !edit && (
          <li className="text-[0.72rem] text-cloud/70">{T.emptyDay}</li>
        )}
        {operadores.map((c, i) => {
          const Icon = iconFor(c.contacto)
          return (
            <li key={`${c.negocio}-${i}`} className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[0.82rem] font-semibold leading-tight text-ink">{c.negocio}</span>
                  {c.cerrado && (
                    <span className="shrink-0 rounded-full bg-[#6C3A8E]/15 px-1.5 py-0.5 text-[0.56rem] font-bold uppercase tracking-wide text-[#6C3A8E]">
                      {T.comercioCerrado}
                    </span>
                  )}
                </span>
                <span className="block truncate text-[0.7rem] text-cloud/70">
                  {c.categoria} · {c.producto}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <SelloChip sello={fichaDeComercio(c.negocio, c.producto).sello} X={X} />
                  <ModulosDots ficha={fichaDeComercio(c.negocio, c.producto)} X={X} lang={lang} />
                </span>
                {c.direccion && (
                  <span className="mt-0.5 flex items-start gap-1 text-[0.66rem] text-cloud/70">
                    <MapPin className="mt-[2px] h-3 w-3 shrink-0" aria-hidden /> {c.direccion}
                  </span>
                )}
              </span>
              {c.contacto && (
                <a
                  href={c.contacto}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${T.support}: ${c.negocio}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#6C3A8E]/30 bg-white px-2.5 py-1 text-[0.68rem] font-semibold text-[#6C3A8E] transition hover:bg-[#6C3A8E]/[0.06]"
                >
                  <Icon className="h-3 w-3" /> {T.support}
                </a>
              )}
              {edit && (
                <button
                  type="button"
                  onClick={() => edit.removeOperador(i)}
                  aria-label={`${T.removeItemLabel}: ${c.negocio}`}
                  className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.1] bg-white text-cloud/70 transition hover:border-rose-300 hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {edit && (
        <div className="border-t border-dashed border-[#6C3A8E]/25 px-3 py-2">
          <button
            type="button"
            onClick={() => setOpenAdd((v) => !v)}
            className="inline-flex min-h-[32px] w-full cursor-pointer items-center justify-center gap-1 rounded-full border border-[#6C3A8E]/30 bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-[#6C3A8E] transition hover:bg-[#6C3A8E]/[0.06]"
          >
            <Plus className="h-3.5 w-3.5" /> {T.addToSection}
          </button>
          {openAdd && (
            <div className="mt-2 space-y-1">
              {opciones.length === 0 ? (
                <p className="px-1 py-1 text-[0.7rem] text-cloud/70">{T.noMoreOptions}</p>
              ) : (
                opciones.map((o, i) => (
                  <button
                    key={`${o.negocio}-${i}`}
                    type="button"
                    onClick={() => edit.addOperador(o)}
                    className="flex w-full items-start gap-1.5 rounded-lg border border-black/[0.06] bg-white px-2 py-1.5 text-left transition hover:border-[#6C3A8E]/40 hover:bg-[#6C3A8E]/[0.04]"
                  >
                    <Plus className="mt-[2px] h-3.5 w-3.5 shrink-0 text-[#6C3A8E]" />
                    <span className="min-w-0">
                      <span className="block truncate text-[0.78rem] font-semibold text-ink">{o.negocio}</span>
                      <span className="block truncate text-[0.66rem] text-cloud/70">
                        {o.categoria} · {o.producto}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/* Encabezado de sección dentro de la columna del día. El tinte distingue de un
   vistazo actividades / plato / comer / dormir. */
type Tone = 'green' | 'sun' | 'orange' | 'blue'
const TONE: Record<Tone, string> = {
  green: 'bg-accent/[0.06] text-accent/80',
  sun: 'bg-sun/[0.14] text-[#8A6A00]',
  orange: 'bg-[#E8871E]/[0.12] text-[#9A5510]',
  blue: 'bg-[#1E88C7]/[0.12] text-[#0B4F7A]',
}

function ColSection({
  icon: Icon,
  title,
  tone,
  children,
}: {
  icon: LucideIcon
  title: string
  tone: Tone
  children: ReactNode
}) {
  return (
    <section className="border-t border-black/[0.06] first:border-t-0">
      <h4
        className={`flex items-center gap-1.5 px-3.5 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.14em] ${TONE[tone]}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" /> {title}
      </h4>
      {children}
    </section>
  )
}

/* Chip compacto de metadato (dificultad, duración, valoración…). */
function MetaChip({ icon: Icon, children, title }: { icon: LucideIcon; children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className="inline-flex max-w-full items-center gap-1 rounded-full bg-black/[0.04] px-1.5 py-0.5 text-[0.64rem] font-semibold text-cloud/70"
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden />
      {/* El rótulo ("Dificultad", "Duración"…) solo estaba en title=, que no llega a táctil ni a teclado. */}
      {title && <span className="sr-only">{title}: </span>}
      <span className="truncate">{children}</span>
    </span>
  )
}

/* Botón-icono compacto para las acciones de cada ficha. */
function IconLink({
  href,
  icon: Icon,
  label,
  accent = 'accent',
}: {
  href: string
  icon: LucideIcon
  label: string
  accent?: 'accent' | 'wa'
}) {
  const styles =
    accent === 'wa'
      ? 'border-[#25D366]/40 text-[#128C4B] hover:border-[#25D366] hover:bg-[#25D366]/[0.08] focus-visible:ring-[#25D366]'
      : 'border-accent/25 text-accent hover:border-accent/60 hover:bg-accent/[0.07] focus-visible:ring-accent'
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full border bg-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-white ${styles}`}
    >
      <Icon className="h-4 w-4" />
    </a>
  )
}

/* Lista de fichas reales del catálogo (itinerario, "comer" y "dormir").
   Solo se pinta lo que existe: nada inventado. */
function ItemRows({
  items,
  T,
  X,
  lang,
  onRemove,
  onMove,
  silverMarks = false,
  pausaDespuesDe,
}: {
  items: PlanItem[]
  T: Dict
  X: X
  lang: Lang
  onRemove?: (idx: number) => void
  onMove?: (idx: number, dir: -1 | 1) => void
  /** Turismo silver: muestra las marcas de ritmo, caminata y duración. */
  silverMarks?: boolean
  /** Índice tras el cual se muestra la "pausa sugerida" (turismo silver con pausas). */
  pausaDespuesDe?: number
}) {
  const mini =
    'grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.1] bg-white text-cloud/70 transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
  return (
    <ul className="divide-y divide-black/[0.05]">
      {items.map((item, i) => {
        const Icon = KIND_ICON[item.kind] ?? Sparkles
        return (
          <li key={`${item.link || item.title}-${i}`}>
            <div className="px-3 py-2.5">
              <div className="flex gap-2.5">
                <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-accent/10 text-accent">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-1.5">
                    <p className="line-clamp-2 flex-1 font-display text-[0.92rem] leading-snug text-ink">{item.title}</p>
                    {onMove && (
                      <>
                        <button type="button" onClick={() => onMove(i, -1)} disabled={i === 0} aria-label={`${X.subir}: ${item.title}`} title={X.subir} className={mini}>
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button type="button" onClick={() => onMove(i, 1)} disabled={i === items.length - 1} aria-label={`${X.bajar}: ${item.title}`} title={X.bajar} className={mini}>
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    {onRemove && (
                      <button
                        type="button"
                        onClick={() => onRemove(i)}
                        aria-label={`${T.removeItemLabel}: ${item.title}`}
                        title={T.removeItemLabel}
                        className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.1] bg-white text-cloud/70 transition hover:border-rose-300 hover:text-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <MetaChip icon={Icon}>{item.tipo}</MetaChip>
                    {item.deRuta && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sun/25 px-1.5 py-0.5 text-[0.66rem] font-semibold text-[#5C4600]">
                        <RouteIcon className="h-2.5 w-2.5" aria-hidden /> {lang === 'es' ? 'En la ruta' : 'On the route'}
                      </span>
                    )}
                    {item.origen === 'personalizado' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-1.5 py-0.5 text-[0.66rem] font-semibold text-accent">
                        <Pencil className="h-2.5 w-2.5" /> {T.customBadge}
                      </span>
                    )}
                    {item.origen === 'operador' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#6C3A8E]/10 px-1.5 py-0.5 text-[0.66rem] font-semibold text-[#6C3A8E]">
                        <Briefcase className="h-2.5 w-2.5" /> {T.operadorBadge}
                      </span>
                    )}
                    {item.dificultad && (
                      <MetaChip icon={Gauge} title={T.difficultyLabel}>{item.dificultad}</MetaChip>
                    )}
                    {item.duracion && (
                      <MetaChip icon={Clock} title={T.durationLabel}>{item.duracion}</MetaChip>
                    )}
                    {item.rating != null && (
                      <MetaChip icon={Star} title={T.ratingLabel}>{item.rating.toFixed(1)}</MetaChip>
                    )}
                  </div>

                  {/* Marcas silver (estimadas, con su base en el tooltip) */}
                  {silverMarks && item.silver && (
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <SilverMarks item={item} X={X} />
                    </div>
                  )}

                  {/* Sellos: estado global + un indicador por módulo con su estado real */}
                  {item.origen !== 'personalizado' && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5">
                      <SelloChip sello={fichaDeItem(item).sello} X={X} />
                      <ModulosDots ficha={fichaDeItem(item)} X={X} lang={lang} />
                    </div>
                  )}

                  {/* Dónde queda — siempre presente en el contrato */}
                  <p className="mt-1 flex items-start gap-1 text-[0.72rem] leading-snug text-cloud/75">
                    <MapPin className="mt-[2px] h-3 w-3 shrink-0 text-accent/70" aria-hidden />
                    <span className="truncate" title={item.lugar}>
                      <span className="sr-only">{T.locationLabel}: </span>
                      {item.lugar}
                    </span>
                  </p>

                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {item.link && (
                      <IconLink href={item.link} icon={ExternalLink} label={`${T.viewSheet}: ${item.title}`} />
                    )}
                    <IconLink href={item.mapsUrl} icon={Map} label={`${T.maps}: ${item.title}`} />
                    {item.whatsapp && (
                      <IconLink
                        href={item.whatsapp}
                        icon={MessageCircle}
                        accent="wa"
                        label={`${T.whatsappLabel}: ${item.title}`}
                      />
                    )}
                    {item.web && (
                      <IconLink href={item.web} icon={Globe} label={`${T.webLabel}: ${item.title}`} />
                    )}
                    {item.tel && (
                      <IconLink href={`tel:${item.tel}`} icon={Phone} label={`${T.phoneLabel}: ${item.title}`} />
                    )}
                  </div>
                </div>
              </div>
            </div>
            {pausaDespuesDe === i && <PausaBloque X={X} />}
          </li>
        )
      })}
    </ul>
  )
}

/* Bloque del directorio "Es natural ayudar a Caldas": comercios locales del municipio. */
function SismoBlock({ comercios, T, X, lang }: { comercios: PlanComercio[]; T: Dict; X: X; lang: Lang }) {
  const iconFor = (c: string) =>
    c.startsWith('tel:') ? Phone : /wa\.me|whatsapp/i.test(c) ? MessageCircle : c.includes('instagram.com') ? Store : Globe
  return (
    <section className="border-t border-black/[0.06] bg-magenta/[0.05]">
      <h4 className="flex items-center gap-1.5 px-3.5 pt-2.5 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-[#A3125F]">
        <HeartHandshake className="h-3.5 w-3.5 shrink-0" /> {T.sismoTitle}
      </h4>
      <p className="px-3.5 pt-0.5 text-[0.72rem] leading-snug text-cloud/70">{T.sismoHelp}</p>
      <ul className="space-y-1.5 px-3.5 py-2.5">
        {comercios.map((c) => {
          const Icon = iconFor(c.contacto)
          return (
            <li key={c.negocio} className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[0.82rem] font-semibold leading-tight text-ink">{c.negocio}</span>
                  {c.cerrado && (
                    <span className="shrink-0 rounded-full bg-magenta/15 px-1.5 py-0.5 text-[0.56rem] font-bold uppercase tracking-wide text-magenta">
                      {T.comercioCerrado}
                    </span>
                  )}
                </span>
                <span className="block truncate text-[0.7rem] text-cloud/70">
                  {c.categoria} · {c.producto}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <SelloChip sello={fichaDeComercio(c.negocio, c.producto).sello} X={X} />
                  <ModulosDots ficha={fichaDeComercio(c.negocio, c.producto)} X={X} lang={lang} />
                </span>
              </span>
              {c.contacto && (
                <a
                  href={c.contacto}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${T.support}: ${c.negocio}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-magenta/30 bg-white px-2.5 py-1 text-[0.68rem] font-semibold text-magenta transition hover:bg-magenta/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta"
                >
                  <Icon className="h-3 w-3" /> {T.support}
                </a>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* Panel de impacto del plan en la reactivación post-sismo. */
function ImpactoPanel({ impacto, T }: { impacto: PlanImpacto; T: Dict }) {
  const hayAfectados = impacto.municipiosAfectadosEnRuta > 0
  return (
    <section className="rounded-xl border border-magenta/20 bg-magenta/[0.05] px-3.5 py-3">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-magenta/15 text-magenta">
          <HeartHandshake className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-[#A3125F]">{T.impactoTitle}</p>
          {hayAfectados ? (
            <p className="mt-0.5 text-[0.82rem] leading-snug text-ink/85">
              {T.impactoRuta(impacto.comerciosAfectadosEnRuta, impacto.municipiosAfectadosEnRuta)}
            </p>
          ) : (
            <p className="mt-0.5 text-[0.82rem] leading-snug text-ink/85">
              {T.impactoRuta(0, 0)}{' '}
              {impacto.sugeridos.length > 0 && (
                <span className="text-cloud/70">
                  {T.impactoSugeridos}: {impacto.sugeridos.map((s) => s.municipio).join(', ')}.
                </span>
              )}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.72rem]">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 font-semibold text-ink ring-1 ring-black/[0.06]">
              <TrendingUp className="h-3 w-3 text-accent-bright" />
              {T.impactoIndice}:{' '}
              {impacto.indicePromedio != null ? (
                <span className="text-accent">
                  {impacto.indicePromedio}
                  {!impacto.indiceVerificado && <span className="ml-0.5 text-[0.62rem] font-normal text-cloud/70">est.</span>}
                </span>
              ) : (
                <span className="text-cloud/70">{T.impactoSinDatos}</span>
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-cloud/70">
              <Database className="h-3 w-3" />
              {T.impactoFuentes(impacto.fuentesConectadas, impacto.fuentesTotal)}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Skeleton animado en columnas (respeta prefers-reduced-motion vía `reduce`). */
function ItinerarySkeleton({ reduce, label }: { reduce: boolean; label: string }) {
  const shimmer = reduce
    ? {}
    : { animate: { opacity: [0.5, 1, 0.5] }, transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const } }
  return (
    <div className="space-y-3">
      {label && <p className="sr-only">{label}</p>}
      <div className="flex h-[min(58vh,520px)] gap-3 overflow-hidden">
        {[0, 1, 2].map((k) => (
          <div
            key={k}
            className="flex h-full w-[85vw] max-w-[340px] shrink-0 flex-col overflow-hidden rounded-2xl border border-black/[0.07] bg-white sm:w-[320px]"
          >
            <div className="flex items-center gap-2.5 border-b border-black/[0.05] bg-accent/[0.06] px-3.5 py-3">
              <motion.span {...shimmer} className="h-10 w-10 rounded-xl bg-accent/25" />
              <motion.span {...shimmer} className="h-4 w-28 rounded bg-black/[0.08]" />
            </div>
            {[0, 1, 2, 3].map((r) => (
              <div key={r} className="flex items-center gap-3 px-3 py-2.5">
                <motion.span {...shimmer} className="h-12 w-12 rounded-xl bg-black/[0.06]" />
                <div className="flex-1 space-y-1.5">
                  <motion.span {...shimmer} className="block h-3.5 w-3/4 rounded bg-black/[0.08]" />
                  <motion.span {...shimmer} className="block h-3 w-1/2 rounded bg-black/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ============================================================== Fondo */
function Ambient() {
  const reduce = useReducedMotion()
  const float = (dur: number, delay = 0) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -24, 0], x: [0, 12, 0] },
          transition: { duration: dur, delay, repeat: Infinity, ease: 'easeInOut' as const },
        }
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]" />
      <motion.div {...float(12)} className="absolute -left-16 top-10 h-72 w-72 rounded-full bg-[#68C41C]/15 blur-[90px]" />
      <motion.div {...float(14, 1)} className="absolute -right-10 bottom-8 h-80 w-80 rounded-full bg-[#FFC318]/15 blur-[90px]" />
      <motion.div {...float(10, 0.5)} className="absolute left-1/3 top-1/2 h-64 w-64 rounded-full bg-[#FF41A9]/10 blur-[90px]" />
    </div>
  )
}
