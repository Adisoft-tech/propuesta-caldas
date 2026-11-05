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
  User, Heart, Baby, Users, X, Check, RotateCcw, MapPin, ArrowRight, ChevronLeft, ChevronRight,
  CalendarDays, CalendarPlus, Wand2, ExternalLink, AlertTriangle, Map, Share2, Copy,
  ChefHat, BedDouble, HeartHandshake, Store, Globe, Phone, MessageCircle,
  Gauge, Clock, Star, Briefcase, TrendingUp, Database,
  Activity, Zap, Feather, Mountain, TreePine, Shuffle, Cookie, Sparkles, Car, Bus,
  Pencil, Plus, Trash2, Mail, Download, Send, CalendarCheck, Loader2, Accessibility, ShieldCheck, ShieldQuestion, ShieldAlert, Flame,
  type LucideIcon,
} from 'lucide-react'
import { estadoPublico } from '@/lib/sellos'
import type { PlanResponse, PlanItem, PlanDay, PlanComercio, PlanImpacto } from '@/lib/plan'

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
    introTitle: 'Arma tu viaje por Caldas',
    introSub: 'Nueve preguntas rápidas, sin registro. Eliges lo que te gusta y te armamos el plan.',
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
    footer: 'Prototipo · Adisoft para Caldas es Natural · fichas reales del catálogo',
    itTitle: 'Tu itinerario por Caldas',
    itSub: (d: string) => `${d} días · contenido real de esnatural.caldas.gov.co`,
    dayLabel: 'Día',
    viewSheet: 'Ver ficha',
    loading: 'Armando tu itinerario con fichas reales…',
    errTitle: 'No pudimos armar el itinerario',
    errBody: 'El catálogo no respondió. Inténtalo de nuevo en un momento.',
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
    alertaFuente: 'Fuente',
    alertaEnVivo: 'boletín vigente',
    alertaRespaldo: 'última lectura verificada',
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
    approveTitle: 'Aprueba y recibe tu itinerario',
    approveSub: 'Te lo enviamos al correo con los enlaces, el mapa y los operadores locales.',
    emailField: 'Tu correo',
    nameField: 'Tu nombre (opcional)',
    hasDatesLabel: '¿Ya tienes fechas para el viaje? (opcional)',
    startDateField: 'Fecha de inicio',
    datesNote: 'Si pones fecha, adjuntamos un calendario (.ics) para sumar el plan día por día.',
    sendEmail: 'Enviar a mi correo',
    sending: 'Enviando…',
    sentOkTitle: '¡Listo! Revisa tu correo',
    sentOkBody: (e: string) => `Te enviamos el itinerario a ${e}.`,
    noProviderTitle: 'Descarga tu calendario',
    noProviderBody: 'Esta demo aún no tiene proveedor de correo, pero puedes bajar el itinerario como calendario.',
    downloadIcs: 'Descargar calendario (.ics)',
    sendErr: 'No se pudo enviar. Intenta de nuevo en un momento.',
    emailInvalid: 'Escribe un correo válido.',
    sendAnother: 'Enviar a otro correo',
  },
  en: {
    reset: 'Restart demo',
    langLabel: 'Change language',
    back: 'Back',
    stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
    introTitle: 'Plan your trip through Caldas',
    introSub: 'Nine quick questions, no sign-up. Pick what you like and we build your plan.',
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
    footer: 'Prototype · Adisoft for Caldas es Natural · real catalog listings',
    itTitle: 'Your Caldas itinerary',
    itSub: (d: string) => `${d} days · real content from esnatural.caldas.gov.co`,
    dayLabel: 'Day',
    viewSheet: 'View listing',
    loading: 'Building your itinerary with real listings…',
    errTitle: 'We could not build the itinerary',
    errBody: 'The catalog did not respond. Please try again in a moment.',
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
    alertaFuente: 'Source',
    alertaEnVivo: 'current bulletin',
    alertaRespaldo: 'last verified reading',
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
    approveTitle: 'Approve and get your itinerary',
    approveSub: 'We email it to you with the links, the map and the local operators.',
    emailField: 'Your email',
    nameField: 'Your name (optional)',
    hasDatesLabel: 'Do you have dates for the trip yet? (optional)',
    startDateField: 'Start date',
    datesNote: 'With a date we attach a calendar (.ics) to add the plan day by day.',
    sendEmail: 'Send to my email',
    sending: 'Sending…',
    sentOkTitle: 'Done! Check your inbox',
    sentOkBody: (e: string) => `We sent the itinerary to ${e}.`,
    noProviderTitle: 'Download your calendar',
    noProviderBody: 'This demo has no email provider yet, but you can download the itinerary as a calendar.',
    downloadIcs: 'Download calendar (.ics)',
    sendErr: 'Could not send. Try again in a moment.',
    emailInvalid: 'Enter a valid email.',
    sendAnother: 'Send to another email',
  },
}
type Dict = typeof t['es']

/* ------------------------------------------------------------------ Datos */
type Interes = { id: string; label: Loc; tag: Loc; icon: LucideIcon; from: string; to: string; img?: string }

const INTERESES: Interes[] = [
  { id: 'cafe', label: { es: 'Café', en: 'Coffee' }, tag: { es: 'Fincas, catación y paisaje cultural', en: 'Farms, tasting and cultural landscape' }, icon: Coffee, from: '#7A4B1E', to: '#4E2E12', img: '/esnatural/foto-centro-sur.jpg' },
  { id: 'termales', label: { es: 'Aguas termales', en: 'Hot springs' }, tag: { es: 'Descanso entre montañas', en: 'Rest among the mountains' }, icon: Droplets, from: '#1E88C7', to: '#0B4F7A' },
  { id: 'senderismo', label: { es: 'Naturaleza y senderismo', en: 'Nature and hiking' }, tag: { es: 'Bosques, nevado y miradores', en: 'Forests, snow peak and lookouts' }, icon: Footprints, from: '#2F7D14', to: '#17420A', img: '/esnatural/foto-norte.jpg' },
  { id: 'aventura', label: { es: 'Aventura', en: 'Adventure' }, tag: { es: 'Parapente, rafting y canopy', en: 'Paragliding, rafting and canopy' }, icon: Compass, from: '#E8871E', to: '#9A5510' },
  { id: 'cultura', label: { es: 'Cultura y patrimonio', en: 'Culture and heritage' }, tag: { es: 'Pueblos, arriería y tradición', en: 'Towns, muleteering and tradition' }, icon: Landmark, from: '#8A3FC0', to: '#54237A', img: '/esnatural/foto-belalcazar.png' },
  { id: 'gastronomia', label: { es: 'Gastronomía', en: 'Gastronomy' }, tag: { es: 'Cocina de montaña y café', en: 'Mountain cuisine and coffee' }, icon: UtensilsCrossed, from: '#E23E96', to: '#8F1E5C' },
  { id: 'aves', label: { es: 'Avistamiento de aves', en: 'Bird watching' }, tag: { es: 'Cientos de especies nativas', en: 'Hundreds of native species' }, icon: Bird, from: '#0EA5A0', to: '#075E5B' },
  { id: 'artesanias', label: { es: 'Artesanías', en: 'Crafts' }, tag: { es: 'Tejido, guadua y cerámica', en: 'Weaving, bamboo and ceramics' }, icon: Palette, from: '#C99A00', to: '#856600', img: '/esnatural/foto-artesanias.png' },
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

// Municipios reconocibles de Caldas (muestra ilustrativa; en producción, catálogo de los 27).
// Los nombres se mantienen iguales en ambos idiomas.
type Muni = { id: string; label: string; img?: string }
const MUNICIPIOS: Muni[] = [
  { id: 'manizales', label: 'Manizales', img: '/esnatural/foto-manizales.jpg' },
  { id: 'villamaria', label: 'Villamaría' },
  { id: 'chinchina', label: 'Chinchiná' },
  { id: 'neira', label: 'Neira' },
  { id: 'salamina', label: 'Salamina' },
  { id: 'aguadas', label: 'Aguadas' },
  { id: 'pensilvania', label: 'Pensilvania' },
  { id: 'riosucio', label: 'Riosucio' },
  { id: 'marmato', label: 'Marmato' },
  { id: 'supia', label: 'Supía' },
  { id: 'anserma', label: 'Anserma' },
  { id: 'belalcazar', label: 'Belalcázar', img: '/esnatural/foto-belalcazar.png' },
  { id: 'la-dorada', label: 'La Dorada' },
]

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
}
const EMPTY: Profile = {
  intereses: [], dias: null, compania: null, ritmo: null, esfuerzo: null,
  alojamiento: null, sabores: null, transporte: null, municipios: [],
}

type Step =
  | 'intro' | 'intereses' | 'dias' | 'compania' | 'ritmo' | 'esfuerzo'
  | 'alojamiento' | 'sabores' | 'transporte' | 'municipios' | 'resultado'
const QUESTION_STEPS: Step[] = [
  'intereses', 'dias', 'compania', 'ritmo', 'esfuerzo', 'alojamiento', 'sabores', 'transporte', 'municipios',
]

/* Etiqueta corta de cada paso, para el stepper del encabezado. */
const STEP_LABELS: Record<Step, Loc> = {
  intro: { es: 'Inicio', en: 'Start' },
  intereses: { es: 'Intereses', en: 'Interests' },
  dias: { es: 'Duración', en: 'Length' },
  compania: { es: 'Compañía', en: 'Company' },
  ritmo: { es: 'Ritmo', en: 'Pace' },
  esfuerzo: { es: 'Esfuerzo', en: 'Effort' },
  alojamiento: { es: 'Alojamiento', en: 'Lodging' },
  sabores: { es: 'Sabores', en: 'Flavors' },
  transporte: { es: 'Transporte', en: 'Transport' },
  municipios: { es: 'Municipios', en: 'Towns' },
  resultado: { es: 'Tu plan', en: 'Your plan' },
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
  const reduce = useReducedMotion()
  const T = t[lang]

  const go = useCallback((s: Step) => {
    setStep(s)
    setNav((n) => n + 1)
  }, [])

  const reset = useCallback(() => {
    setProfile(EMPTY)
    go('intro')
  }, [go])

  const qIndex = QUESTION_STEPS.indexOf(step) // -1 en intro/resultado

  /* Vuelve a la pregunta anterior conservando lo ya respondido. El paso de
     swipe no guarda posición: al volver a él se reinicia desde el principio,
     por eso limpiamos los intereses para no duplicarlos. */
  const stepBack = useCallback(() => {
    const i = QUESTION_STEPS.indexOf(step)
    if (i <= 0) return
    const prev = QUESTION_STEPS[i - 1]
    if (prev === 'intereses') setProfile((p) => ({ ...p, intereses: [] }))
    go(prev)
  }, [step, go])

  return (
    <div className="relative flex h-[100dvh] w-screen items-center justify-center overflow-hidden p-2 sm:p-4">
      <Ambient />

      {/* Una sola tarjeta responsive: sin panel de marca, sin bifurcación móvil/escritorio. */}
      <div className="relative z-10 flex h-[min(880px,92vh)] max-h-[92vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-[22px] border border-black/[0.08] bg-[#FBFAF6] shadow-[0_30px_90px_rgba(29,31,27,0.20)] sm:rounded-[32px]">
        {/* Encabezado delgado: marca a la izquierda, idioma + reinicio a la derecha */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.05] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Image
              src="/esnatural/caldas-es-natural-logo.png"
              alt="Caldas es Natural"
              width={40}
              height={40}
              className="h-8 w-8 shrink-0 object-contain"
              priority
            />
            <span className="truncate font-display text-sm font-semibold text-ink sm:text-base">
              Caldas es Natural
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LangToggle lang={lang} onChange={setLang} label={T.langLabel} />
            {step !== 'intro' && (
              <button
                type="button"
                onClick={reset}
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-black/[0.08] bg-white text-cloud transition hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
                aria-label={T.reset}
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Stepper: atrás + "Paso N de 9" + etiqueta + 9 segmentos */}
        {qIndex >= 0 && (
          <Stepper
            index={qIndex}
            total={QUESTION_STEPS.length}
            label={STEP_LABELS[step][lang]}
            canBack={qIndex > 0}
            onBack={stepBack}
            T={T}
          />
        )}

        {/* Contenido */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${step}-${nav}`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className="absolute inset-0 flex flex-col px-4 pb-4 pt-3 sm:px-6 sm:pb-5"
            >
              {step === 'intro' && <Intro onStart={() => go('intereses')} T={T} />}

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
                    go('compania')
                  }}
                />
              )}

              {step === 'compania' && (
                <ChoiceStep
                  title={T.q3Title}
                  hint={T.q3Hint}
                  columns={2}
                  options={COMPANIA}
                  lang={lang}
                  selected={profile.compania}
                  onPick={(id) => {
                    setProfile((p) => ({ ...p, compania: id }))
                    go('ritmo')
                  }}
                />
              )}

              {step === 'ritmo' && (
                <ChoiceStep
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

              {step === 'resultado' && <Result profile={profile} onReset={reset} reduce={!!reduce} lang={lang} T={T} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Pie */}
        <div className="shrink-0 px-4 pb-3 pt-1 text-center text-[0.66rem] text-cloud/50 sm:px-6 sm:text-[0.72rem]">
          {T.footerGastro}
        </div>
      </div>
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

/* ============================================================== Lang toggle */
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
            className="relative z-10 min-w-[40px] cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-white"
          >
            {active && (
              <motion.span
                layoutId="langPill"
                className="absolute inset-0 -z-10 rounded-full bg-accent"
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

/* ============================================================== Intro */
function Intro({ onStart, T }: { onStart: () => void; T: Dict }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-2 text-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="mb-6 grid h-24 w-24 place-items-center rounded-3xl bg-white shadow-lg ring-1 ring-black/[0.06] sm:h-28 sm:w-28"
      >
        <Image
          src="/esnatural/caldas-es-natural-logo.png"
          alt="Caldas es Natural"
          width={80}
          height={80}
          className="h-16 w-16 object-contain sm:h-20 sm:w-20"
          priority
        />
      </motion.div>
      <h1 className="max-w-[16ch] font-display text-3xl leading-tight text-ink sm:text-5xl">{T.introTitle}</h1>
      <p className="mt-4 max-w-[46ch] text-[0.95rem] leading-relaxed text-cloud/70 sm:text-lg">{T.introSub}</p>
      <button
        type="button"
        onClick={onStart}
        className="mt-8 inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-full bg-accent px-10 py-4 text-base font-semibold text-white shadow-lg transition hover:bg-accent-hover active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] sm:text-lg"
      >
        {T.start} <ArrowRight className="h-5 w-5" />
      </button>
      <p className="mt-6 text-xs text-cloud/55 sm:text-sm">{T.introTime}</p>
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

  return (
    <div className="mx-auto flex h-full w-full max-w-[380px] flex-col">
      <div className="mb-3 text-center">
        <h2 className="font-display text-2xl text-ink">{T.q1Title}</h2>
        <p className="mt-1 text-sm text-cloud/65">{T.q1Help}</p>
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
              <p className="text-sm text-cloud/65">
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
            aria-label={T.pass}
            className="grid h-16 w-16 cursor-pointer place-items-center rounded-full border border-black/10 bg-white text-cloud shadow-sm transition hover:border-rose-300 hover:text-rose-500 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            <X className="h-7 w-7" strokeWidth={2.5} />
          </button>
          <div className="text-center">
            <div className="tnum font-display text-lg text-ink">
              {Math.min(i + 1, total)}
              <span className="text-cloud/40">/{total}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => decide(1)}
            aria-label={T.like}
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
              style={{ opacity: likeOpacity }}
              className="pointer-events-none absolute left-5 top-6 rotate-[-14deg] rounded-lg border-[3px] border-white px-3 py-1 text-lg font-black uppercase tracking-wide"
            >
              {T.like}
            </motion.span>
            <motion.span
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
  title,
  hint,
  options,
  selected,
  onPick,
  columns,
  lang,
  compact = false,
}: {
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
        <p className="mt-1 text-sm text-cloud/65">{hint}</p>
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
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl transition ${
                  active ? 'bg-white/20 text-white' : 'bg-accent/10 text-accent group-hover:bg-accent/15'
                }`}
              >
                <Icon className="h-5 w-5" />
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
        <p className="mt-1 text-sm text-cloud/65">{T.q2Hint}</p>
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
  selected,
  onToggle,
  onContinue,
  onSurprise,
}: {
  T: Dict
  selected: string[]
  onToggle: (id: string) => void
  onContinue: () => void
  onSurprise: () => void
}) {
  const count = selected.length
  return (
    <div className="mx-auto flex h-full w-full max-w-[760px] flex-col">
      <div className="mb-4 text-center">
        <h2 className="font-display text-2xl text-ink sm:text-3xl">{T.q4Title}</h2>
        <p className="mt-1 text-sm text-cloud/65">{T.q4Hint}</p>
      </div>

      {/* Grid con scroll interno propio */}
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {MUNICIPIOS.map(({ id, label, img }) => {
            const active = selected.includes(id)
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggle(id)}
                aria-pressed={active}
                className={`flex min-h-[56px] cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] ${
                  active
                    ? 'border-accent bg-accent text-white shadow-md'
                    : 'border-black/[0.08] bg-white text-ink hover:border-accent/40 hover:shadow-sm'
                }`}
              >
                <span
                  className={`relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg transition ${
                    active ? 'bg-white/20 text-white' : 'bg-accent/10 text-accent'
                  }`}
                >
                  {img ? (
                    <Image src={img} alt="" fill sizes="40px" className="object-cover" />
                  ) : (
                    <MapPin className="h-4 w-4" />
                  )}
                </span>
                <span className="flex-1 truncate font-display text-[0.95rem] leading-tight">{label}</span>
                {active && <Check className="h-4 w-4 shrink-0" strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Acciones fijas */}
      <div className="mt-3 shrink-0 space-y-2">
        <div className="h-4 text-center text-[0.72rem] font-semibold text-accent">
          {count > 0 ? T.selectedCount(count) : ''}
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
   Llama a /api/plan con el perfil, muestra un estado de carga elegante y luego
   renderiza el ITINERARIO REAL (fichas del catálogo esnatural.caldas.gov.co)
   como una FILA DE COLUMNAS POR DÍA. El contenido del catálogo llega en
   español; la UI se traduce ES/EN. */
type FetchState =
  | { status: 'loading' }
  | { status: 'ok'; plan: PlanResponse }
  | { status: 'error' }

function Result({
  profile,
  onReset,
  reduce,
  lang,
  T,
}: {
  profile: Profile
  onReset: () => void
  reduce: boolean
  lang: Lang
  T: Dict
}) {
  const [state, setState] = useState<FetchState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [copied, setCopied] = useState(false)
  /* Copia editable del plan: el usuario puede agregar / cambiar / quitar. */
  const [draft, setDraft] = useState<PlanResponse | null>(null)
  const [editing, setEditing] = useState(false)

  const shareText = draft?.shareText ?? ''
  const onCopy = useCallback(() => {
    if (!shareText) return
    navigator.clipboard?.writeText(shareText).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      },
      () => {},
    )
  }, [shareText])

  /* -------- Mutaciones del itinerario (sobre la copia editable) -------- */
  const mutateDay = useCallback((n: number, fn: (d: PlanDay) => PlanDay) => {
    setDraft((prev) =>
      prev ? { ...prev, days: prev.days.map((d) => (d.n === n ? fn(d) : d)) } : prev,
    )
  }, [])

  const dayEditor = useCallback(
    (n: number): DayEdit => ({
      removeItem: (sec, idx) =>
        mutateDay(n, (d) => ({ ...d, [sec]: (d[sec] ?? []).filter((_, i) => i !== idx) })),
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

  useEffect(() => {
    let alive = true
    setState({ status: 'loading' })
    const ctrl = new AbortController()
    fetch('/api/plan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...profile, lang }),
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
          setEditing(false)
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
    // re-pide para actualizar la narrativa/notas al idioma elegido.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, lang])

  const interesLabels = INTERESES.filter((it) =>
    (draft ? draft.usedInterests : profile.intereses).includes(it.id),
  )

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Encabezado compacto */}
      <div className="mb-3 shrink-0 text-center">
        <div className="flex items-center justify-center gap-2">
          <motion.span
            initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 16 }}
            className="grid h-9 w-9 place-items-center rounded-full bg-accent text-white shadow-md"
          >
            <MapPin className="h-4.5 w-4.5" strokeWidth={2.4} />
          </motion.span>
          <h2 className="font-display text-xl text-ink sm:text-2xl">{T.itTitle}</h2>
        </div>
        <p className="mx-auto mt-1 max-w-[52ch] text-[0.78rem] leading-snug text-cloud/65">
          {T.itSub(profile.dias != null ? String(profile.dias) : '—')}
        </p>
        {state.status === 'ok' && interesLabels.length > 0 && (
          <div className="mt-2 flex flex-wrap justify-center gap-1.5">
            {interesLabels.map((it) => {
              const Ic = it.icon
              return (
                <span
                  key={it.id}
                  className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-0.5 text-[0.68rem] font-semibold text-accent"
                >
                  <Ic className="h-3 w-3" /> {it.label[lang]}
                </span>
              )
            })}
          </div>
        )}
      </div>

      {/* Cuerpo: columnas por día + mapa + acciones (scroll vertical mínimo) */}
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {state.status === 'loading' && <ItinerarySkeleton reduce={reduce} label={T.loading} />}

        {state.status === 'error' && (
          <div className="grid h-full place-items-center text-center">
            <div>
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-rose-100 text-rose-500">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <p className="font-display text-lg text-ink">{T.errTitle}</p>
              <p className="mx-auto mt-1 max-w-[38ch] text-[0.82rem] text-cloud/65">{T.errBody}</p>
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
          <div className="space-y-3 pb-1">
            {draft.intro && (
              <p className="rounded-xl bg-accent/[0.05] px-3.5 py-2.5 text-[0.84rem] leading-snug text-ink/80">
                {draft.intro}
              </p>
            )}

            {draft.impacto && <ImpactoPanel impacto={draft.impacto} T={T} />}

            {/* Barra de edición del itinerario */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/15 bg-white px-3 py-2">
              <p className="text-[0.74rem] leading-snug text-cloud/70">
                {editing ? T.editHint : T.approveSub}
              </p>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.78rem] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6] ${
                  editing
                    ? 'bg-accent text-white hover:bg-accent-hover'
                    : 'border border-accent/30 bg-white text-accent hover:bg-accent/[0.06]'
                }`}
              >
                {editing ? <Check className="h-4 w-4" strokeWidth={3} /> : <Pencil className="h-4 w-4" />}
                {editing ? T.editDone : T.editItinerary}
              </button>
            </div>

            <a
              href="/confianza"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-xl border border-accent/20 bg-accent/[0.04] px-3 py-2 text-[0.76rem] font-semibold text-accent transition hover:bg-accent/[0.08]"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> {T.sellosLink}
              </span>
              <span className="text-[0.7rem] font-medium text-cloud/60">{T.sellosHint} →</span>
            </a>

            {/* Fila horizontal de columnas por día */}
            <div className="relative">
              <div
                className={`flex snap-x gap-3 overflow-x-auto overflow-y-hidden pb-2 ${
                  editing ? 'h-[min(72vh,680px)]' : 'h-[min(58vh,520px)]'
                }`}
              >
                {draft.days.map((day, di) => (
                  <DayColumn
                    key={day.n}
                    day={day}
                    index={di}
                    reduce={reduce}
                    T={T}
                    edit={editing ? dayEditor(day.n) : null}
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
              <p className="flex items-center justify-center gap-1 text-[0.7rem] font-medium text-cloud/50">
                {T.swipeDays} <ChevronRight className="h-3.5 w-3.5" />
              </p>
            )}

            {draft.note && (
              <p className="rounded-xl border border-accent/15 bg-accent/[0.05] px-3 py-2 text-[0.76rem] leading-snug text-cloud/70">
                {draft.note}
              </p>
            )}

            {/* Mapa de la ruta, a todo el ancho */}
            {draft.mapsEmbedUrl && (
              <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white">
                <div className="flex items-center justify-between gap-2 bg-accent/[0.05] px-3.5 py-2">
                  <p className="flex items-center gap-1.5 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-accent/75">
                    <Map className="h-3.5 w-3.5" /> {T.mapTitle}
                  </p>
                  <p className="truncate text-[0.66rem] text-cloud/55">{T.mapHint}</p>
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

            {/* Acciones del plan */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(draft.shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-3 py-2.5 text-[0.82rem] font-semibold text-white shadow-sm transition hover:brightness-95 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                <Share2 className="h-4 w-4" /> {T.share}
              </a>
              <button
                type="button"
                onClick={onCopy}
                aria-label={T.copy}
                className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-accent/30 bg-white px-4 py-2.5 text-[0.82rem] font-semibold text-accent transition hover:border-accent/60 hover:bg-accent/[0.05] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                {copied ? <Check className="h-4 w-4" strokeWidth={3} /> : <Copy className="h-4 w-4" />}
                {copied ? T.copied : T.copy}
              </button>
              <a
                href={draft.mapsAllUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-black/[0.08] bg-white px-3 py-2.5 text-[0.82rem] font-semibold text-cloud/80 transition hover:border-accent/40 hover:text-accent active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
              >
                <Map className="h-4 w-4" /> {T.mapsAll}
              </a>
            </div>

            {/* Aprobar y recibir por correo (con calendario opcional) */}
            <EmailPanel plan={draft} lang={lang} T={T} />

            <button
              type="button"
              onClick={onReset}
              className="mx-auto mt-1 inline-flex min-h-[44px] w-full max-w-[420px] cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-accent-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
            >
              <RotateCcw className="h-4 w-4" /> {T.startOver}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------- Columna de un día */
function DayColumn({
  day,
  index,
  reduce,
  T,
  edit,
}: {
  day: PlanDay
  index: number
  reduce: boolean
  T: Dict
  edit: DayEdit | null
}) {
  return (
    <motion.article
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: reduce ? 0 : index * 0.06, ease: EASE_OUT }}
      className={`flex h-full w-[85vw] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-white shadow-sm sm:w-[320px] ${
        edit ? 'border-accent/40 ring-1 ring-accent/20' : 'border-black/[0.07]'
      }`}
    >
      {/* Cabecera del día */}
      <header className="shrink-0 border-b border-black/[0.06] bg-accent/[0.06] px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="tnum grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent font-display text-lg font-bold leading-none text-white">
            {day.n}
          </span>
          <div className="min-w-0">
            <p className="text-[0.56rem] font-bold uppercase tracking-[0.16em] text-cloud/55">
              {T.dayLabel} {day.n}
            </p>
            <h3 className="truncate font-display text-[1.05rem] leading-tight text-ink">{day.municipio}</h3>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {day.subregion && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[0.64rem] font-semibold text-accent ring-1 ring-accent/20">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate" title={day.subregion}>
                <span className="sr-only">{T.regionLabel}: </span>
                {day.subregion}
              </span>
            </span>
          )}
          {day.impacto && day.impacto.comerciosAfectados > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-magenta/[0.08] px-2.5 py-0.5 text-[0.64rem] font-semibold text-magenta ring-1 ring-magenta/20">
              <HeartHandshake className="h-3 w-3 shrink-0" aria-hidden />
              {T.dayAfectados(day.impacto.comerciosAfectados)}
              {day.impacto.indice != null && <span className="opacity-70"> · {day.impacto.indice}</span>}
            </span>
          )}
        </div>
      </header>

      {/* Avisos de seguridad con fuente (p. ej. volcán Nevado del Ruiz, SGC) */}
      {day.alertas && day.alertas.length > 0 && (
        <div className="shrink-0 space-y-1.5 border-b border-black/[0.06] bg-[#E8871E]/[0.10] px-3.5 py-2">
          {day.alertas.map((a) => (
            <div key={a.titulo} className="flex items-start gap-2">
              <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9A5510]" aria-hidden />
              <p className="text-[0.7rem] leading-snug text-[#6B3A08]">
                <span className="font-bold">{a.titulo}.</span> {a.texto}{' '}
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline underline-offset-2"
                >
                  {T.alertaFuente}: SGC · {a.fecha}
                </a>{' '}
                <span className="opacity-70">({a.enVivo ? T.alertaEnVivo : T.alertaRespaldo})</span>
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Cuerpo con scroll propio: la fila de columnas queda siempre alineada */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {day.narrative && (
          <p className="px-3.5 pb-1 pt-2.5 text-[0.76rem] leading-snug text-cloud/70">{day.narrative}</p>
        )}

        <ColSection icon={Compass} title={T.activitiesTitle} tone="green">
          {day.items.length === 0 && !edit ? (
            <p className="px-3.5 py-2.5 text-[0.78rem] text-cloud/60">{T.emptyDay}</p>
          ) : (
            <ItemRows
              items={day.items}
              T={T}
              onRemove={edit ? (i) => edit.removeItem('items', i) : undefined}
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
                <p className="mt-0.5 text-[0.74rem] leading-snug text-cloud/70">{day.plato.nota}</p>
                {day.plato.foto && (
                  <p className="mt-1 text-[0.6rem] italic text-cloud/45">{T.dishPhotoRef}</p>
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
              onRemove={edit ? (i) => edit.removeItem('comer', i) : undefined}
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
              onRemove={edit ? (i) => edit.removeItem('dormir', i) : undefined}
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
            edit={edit}
          />
        )}

        {/* Directorio "Es natural ayudar a Caldas" (comercios del sismo) */}
        {day.comercios && day.comercios.length > 0 && (
          <SismoBlock comercios={day.comercios} T={T} />
        )}
      </div>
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
            <p className="px-1 py-1 text-[0.7rem] text-cloud/60">{T.noMoreOptions}</p>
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
                  <span className="block truncate text-[0.66rem] text-cloud/60">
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
/** Estado público del sello de un prestador: "Sin verificar" o "RNT declarado". */
function SelloChip({ sello, hint }: { sello: NonNullable<PlanItem['sello']>; hint: string }) {
  return (
    <a
      href="/confianza#estado"
      target="_blank"
      rel="noopener noreferrer"
      title={`${sello.detalle} ${hint}.`}
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[0.62rem] font-semibold transition hover:brightness-95 ${
        sello.nivel === 0 ? 'bg-black/[0.05] text-cloud/60' : 'bg-sun/20 text-[#8A6A00]'
      }`}
    >
      {sello.nivel === 0 ? <ShieldQuestion className="h-2.5 w-2.5" /> : <ShieldAlert className="h-2.5 w-2.5" />}
      {sello.etiqueta}
    </a>
  )
}

function OperadoresSection({
  operadores,
  opciones,
  T,
  edit,
}: {
  operadores: PlanComercio[]
  opciones: PlanComercio[]
  T: Dict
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
          <li className="text-[0.72rem] text-cloud/55">{T.emptyDay}</li>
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
                <span className="block truncate text-[0.7rem] text-cloud/65">
                  {c.categoria} · {c.producto}
                </span>
                <span className="mt-0.5 flex">
                  <SelloChip sello={estadoPublico(c.negocio, c.producto)} hint={T.sellosHint} />
                </span>
                {c.direccion && (
                  <span className="mt-0.5 flex items-start gap-1 text-[0.66rem] text-cloud/55">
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
                  className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.1] bg-white text-cloud/60 transition hover:border-rose-300 hover:text-rose-500"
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
                <p className="px-1 py-1 text-[0.7rem] text-cloud/60">{T.noMoreOptions}</p>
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
                      <span className="block truncate text-[0.66rem] text-cloud/60">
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
      <Icon className="h-3 w-3 shrink-0" />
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
  onRemove,
}: {
  items: PlanItem[]
  T: Dict
  onRemove?: (idx: number) => void
}) {
  return (
    <ul className="divide-y divide-black/[0.05]">
      {items.map((item, i) => {
        const Icon = KIND_ICON[item.kind] ?? Sparkles
        return (
          <li key={`${item.link || item.title}-${i}`} className="px-3 py-2.5">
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
                  <p className="line-clamp-2 flex-1 font-display text-[0.9rem] leading-snug text-ink">{item.title}</p>
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(i)}
                      aria-label={`${T.removeItemLabel}: ${item.title}`}
                      className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-black/[0.1] bg-white text-cloud/60 transition hover:border-rose-300 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <MetaChip icon={Icon}>{item.tipo}</MetaChip>
                  {item.origen === 'personalizado' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-1.5 py-0.5 text-[0.62rem] font-semibold text-accent">
                      <Pencil className="h-2.5 w-2.5" /> {T.customBadge}
                    </span>
                  )}
                  {item.origen === 'operador' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#6C3A8E]/10 px-1.5 py-0.5 text-[0.62rem] font-semibold text-[#6C3A8E]">
                      <Briefcase className="h-2.5 w-2.5" /> {T.operadorBadge}
                    </span>
                  )}
                  {item.sello && <SelloChip sello={item.sello} hint={T.sellosHint} />}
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

                {/* Dónde queda — siempre presente en el contrato */}
                <p className="mt-1 flex items-start gap-1 text-[0.7rem] leading-snug text-cloud/65">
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
          </li>
        )
      })}
    </ul>
  )
}

/* Bloque del directorio "Es natural ayudar a Caldas": comercios locales del municipio. */
function SismoBlock({ comercios, T }: { comercios: PlanComercio[]; T: Dict }) {
  const iconFor = (c: string) =>
    c.startsWith('tel:') ? Phone : /wa\.me|whatsapp/i.test(c) ? MessageCircle : c.includes('instagram.com') ? Store : Globe
  return (
    <section className="border-t border-black/[0.06] bg-magenta/[0.05]">
      <h4 className="flex items-center gap-1.5 px-3.5 pt-2.5 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-magenta/80">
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
                <span className="block truncate text-[0.7rem] text-cloud/65">
                  {c.categoria} · {c.producto}
                </span>
                <span className="mt-0.5 flex">
                  <SelloChip sello={estadoPublico(c.negocio, c.producto)} hint={T.sellosHint} />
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
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-magenta/80">{T.impactoTitle}</p>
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
                  {!impacto.indiceVerificado && <span className="ml-0.5 text-[0.62rem] font-normal text-cloud/45">est.</span>}
                </span>
              ) : (
                <span className="text-cloud/55">{T.impactoSinDatos}</span>
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-cloud/55">
              <Database className="h-3 w-3" />
              {T.impactoFuentes(impacto.fuentesConectadas, impacto.fuentesTotal)}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Aprobar el itinerario y recibirlo por correo. Fecha opcional: si se indica, el
   correo lleva un calendario (.ics) con un evento por día. Sin proveedor de
   correo configurado, se ofrece la descarga directa del .ics. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function b64ToBlob(b64: string, type: string): Blob {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

type SendState =
  | { s: 'idle' }
  | { s: 'sending' }
  | { s: 'ok'; email: string; ics: string | null }
  | { s: 'no-provider'; ics: string | null }
  | { s: 'error' }

function EmailPanel({ plan, lang, T }: { plan: PlanResponse; lang: Lang; T: Dict }) {
  const [email, setEmail] = useState('')
  const [nombre, setNombre] = useState('')
  const [hasDates, setHasDates] = useState(false)
  const [fecha, setFecha] = useState('')
  const [touched, setTouched] = useState(false)
  const [send, setSend] = useState<SendState>({ s: 'idle' })

  const emailOk = EMAIL_RE.test(email.trim())

  const downloadIcs = (b64: string) => {
    try {
      const url = URL.createObjectURL(b64ToBlob(b64, 'text/calendar'))
      const a = document.createElement('a')
      a.href = url
      a.download = 'itinerario-caldas.ics'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 2000)
    } catch {
      /* noop */
    }
  }

  const submit = async () => {
    setTouched(true)
    if (!emailOk) return
    setSend({ s: 'sending' })
    try {
      const res = await fetch('/api/enviar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          plan,
          email: email.trim(),
          nombre: nombre.trim() || undefined,
          fechaInicio: hasDates && fecha ? fecha : null,
          lang,
        }),
      })
      const data = (await res.json().catch(() => null)) as
        | { ok: boolean; enviado: boolean; reason?: string; ics?: string | null }
        | null
      if (data?.enviado) {
        setSend({ s: 'ok', email: email.trim(), ics: data.ics ?? null })
      } else if (data?.reason === 'sin-proveedor') {
        setSend({ s: 'no-provider', ics: data.ics ?? null })
      } else {
        setSend({ s: 'error' })
      }
    } catch {
      setSend({ s: 'error' })
    }
  }

  if (send.s === 'ok') {
    return (
      <div className="rounded-2xl border border-accent/25 bg-accent/[0.05] px-4 py-4 text-center">
        <div className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full bg-accent text-white">
          <Check className="h-5 w-5" strokeWidth={3} />
        </div>
        <p className="font-display text-[1rem] text-ink">{T.sentOkTitle}</p>
        <p className="mx-auto mt-1 max-w-[40ch] text-[0.8rem] text-cloud/70">{T.sentOkBody(send.email)}</p>
        {send.ics && (
          <button
            type="button"
            onClick={() => downloadIcs(send.ics!)}
            className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-accent/30 bg-white px-4 py-2 text-[0.8rem] font-semibold text-accent transition hover:bg-accent/[0.06]"
          >
            <CalendarCheck className="h-4 w-4" /> {T.downloadIcs}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setSend({ s: 'idle' })
            setEmail('')
          }}
          className="mt-2 block w-full text-[0.74rem] font-semibold text-cloud/55 underline-offset-2 hover:underline"
        >
          {T.sendAnother}
        </button>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-accent/20 bg-white px-4 py-4">
      <p className="flex items-center gap-1.5 font-display text-[1rem] text-ink">
        <Mail className="h-4 w-4 text-accent" /> {T.approveTitle}
      </p>
      <p className="mt-0.5 text-[0.78rem] leading-snug text-cloud/70">{T.approveSub}</p>

      <div className="mt-3 space-y-2">
        <label className="block">
          <span className="mb-1 block text-[0.7rem] font-semibold uppercase tracking-wide text-cloud/60">
            {T.emailField}
          </span>
          <input
            type="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="tucorreo@ejemplo.com"
            className={`w-full rounded-lg border bg-white px-3 py-2 text-[0.85rem] text-ink outline-none focus:border-accent ${
              touched && !emailOk ? 'border-rose-300' : 'border-black/[0.12]'
            }`}
          />
          {touched && !emailOk && (
            <span className="mt-1 block text-[0.7rem] text-rose-500">{T.emailInvalid}</span>
          )}
        </label>

        <label className="block">
          <span className="mb-1 block text-[0.7rem] font-semibold uppercase tracking-wide text-cloud/60">
            {T.nameField}
          </span>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-lg border border-black/[0.12] bg-white px-3 py-2 text-[0.85rem] text-ink outline-none focus:border-accent"
          />
        </label>

        <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-accent/[0.04] px-3 py-2">
          <input
            type="checkbox"
            checked={hasDates}
            onChange={(e) => setHasDates(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#2F7D14]"
          />
          <span className="min-w-0">
            <span className="block text-[0.8rem] font-semibold text-ink">{T.hasDatesLabel}</span>
            <span className="mt-0.5 block text-[0.7rem] leading-snug text-cloud/65">{T.datesNote}</span>
          </span>
        </label>

        {hasDates && (
          <label className="block">
            <span className="mb-1 block text-[0.7rem] font-semibold uppercase tracking-wide text-cloud/60">
              {T.startDateField}
            </span>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="w-full rounded-lg border border-black/[0.12] bg-white px-3 py-2 text-[0.85rem] text-ink outline-none focus:border-accent"
            />
          </label>
        )}
      </div>

      {send.s === 'no-provider' && (
        <div className="mt-3 rounded-lg border border-sun/40 bg-sun/[0.12] px-3 py-2.5">
          <p className="text-[0.78rem] font-semibold text-[#8A6A00]">{T.noProviderTitle}</p>
          <p className="mt-0.5 text-[0.72rem] leading-snug text-[#8A6A00]/80">{T.noProviderBody}</p>
          {send.ics ? (
            <button
              type="button"
              onClick={() => downloadIcs(send.ics!)}
              className="mt-2 inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#8A6A00] px-4 py-1.5 text-[0.78rem] font-semibold text-white transition hover:brightness-110"
            >
              <Download className="h-4 w-4" /> {T.downloadIcs}
            </button>
          ) : (
            <p className="mt-1 text-[0.72rem] text-[#8A6A00]/70">{T.datesNote}</p>
          )}
        </div>
      )}

      {send.s === 'error' && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[0.78rem] text-rose-600">
          {T.sendErr}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={send.s === 'sending'}
        className="mt-3 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-accent px-6 py-2.5 text-[0.85rem] font-semibold text-white shadow-md transition hover:bg-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
      >
        {send.s === 'sending' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> {T.sending}
          </>
        ) : (
          <>
            <Send className="h-4 w-4" /> {T.sendEmail}
          </>
        )}
      </button>
    </div>
  )
}

/* Skeleton animado en columnas (respeta prefers-reduced-motion vía `reduce`). */
function ItinerarySkeleton({ reduce, label }: { reduce: boolean; label: string }) {
  const shimmer = reduce
    ? {}
    : { animate: { opacity: [0.5, 1, 0.5] }, transition: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const } }
  return (
    <div className="space-y-3">
      <p className="text-center text-[0.8rem] font-medium text-accent">{label}</p>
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
