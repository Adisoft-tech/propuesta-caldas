import type { PlanItem } from '@/lib/plan'

/* Textos (ES/EN) y categorías de ícono del «Mapa del recorrido».
   Las categorías se DERIVAN de lo que ya trae la ficha (kind, tipo del catálogo, título);
   si nada encaja, ícono genérico: no se adivina. */

export type Lang = 'es' | 'en'

export const TEXTOS = {
  es: {
    eyebrow: 'Tu recorrido',
    titulo: (n: number, municipios: string) => `${n} ${n === 1 ? 'día' : 'días'} en ${municipios}`,
    y: ' y ',
    sub: 'Este es el mapa real de tu viaje. Toca un día para ver su recorrido.',
    subUno: 'Este es el mapa real de tu viaje.',
    dias: 'Días del recorrido',
    dia: (n: number) => `Día ${n}`,
    diaTitulo: (n: number, m: string) => `Día ${n} · ${m}`,
    carro: (km: string, dur: string) => `${km} en carro · ${dur} de camino en total`,
    recta: (km: string) => `${km} en línea recta entre paradas · sin ruta por carretera`,
    calculando: 'Calculando la ruta por carretera…',
    unSoloPunto: 'Solo una parada de este día tiene punto en el mapa.',
    sinPuntos: 'Ninguna parada de este día tiene punto en el mapa. Mira la lista.',
    notaEstimado: 'Distancias y tiempos por carretera: estimados, sin tráfico ni estado de la vía.',
    notaRecta: 'No pudimos calcular la ruta por carretera. La línea punteada va en línea recta y no es el camino real.',
    enCarro: (km: string, dur: string) => `${km} · ${dur} en carro`,
    enRecta: (km: string) => `≈ ${km} en línea recta`,
    sinPunto: 'Sin punto en el mapa: la ficha no trae coordenadas',
    restSinPunto: 'Restaurante sugerido, sin punto en el mapa',
    dormirQue: 'Alojamiento sugerido · aquí empiezas',
    comerQue: (lugar: string) => `Dónde comer · ${lugar}`,
    paradaN: (n: number) => `Parada ${n}`,
    verPlan: 'Ver mi plan completo',
    abrirDia: 'Abrir este día en Google Maps',
    abrirTodo: 'Abrir los municipios en Google Maps',
    leyenda: 'Qué significa cada ícono',
    acercar: 'Acercar el mapa',
    alejar: 'Alejar el mapa',
    atribucion: '© colaboradores de OpenStreetMap',
    atribucionTitulo: 'Derechos de los mapas de OpenStreetMap (abre otra pestaña)',
    nuevaPestana: '(se abre en otra pestaña)',
    cargandoMapa: 'Cargando el mapa…',
    mapaDe: (dia: string, m: string, n: number, lista: string) =>
      `Mapa del recorrido del ${dia} · ${m}, con ${n} ${n === 1 ? 'punto' : 'puntos'} numerados: ${lista}. La lista de paradas junto al mapa dice lo mismo en texto.`,
    sinMapa: 'No hay puntos para dibujar el mapa de este día.',
    sinParadas: 'Este día no tiene paradas.',
  },
  en: {
    eyebrow: 'Your route',
    titulo: (n: number, municipios: string) => `${n} ${n === 1 ? 'day' : 'days'} in ${municipios}`,
    y: ' and ',
    sub: 'This is the real map of your trip. Tap a day to see its route.',
    subUno: 'This is the real map of your trip.',
    dias: 'Days of the route',
    dia: (n: number) => `Day ${n}`,
    diaTitulo: (n: number, m: string) => `Day ${n} · ${m}`,
    carro: (km: string, dur: string) => `${km} by car · ${dur} of driving in total`,
    recta: (km: string) => `${km} as the crow flies between stops · no road route`,
    calculando: 'Calculating the road route…',
    unSoloPunto: 'Only one stop on this day has a point on the map.',
    sinPuntos: 'No stop on this day has a point on the map. See the list.',
    notaEstimado: 'Road distances and times: estimates, without traffic or road conditions.',
    notaRecta: 'We could not calculate the road route. The dotted line is straight and is not the real road.',
    enCarro: (km: string, dur: string) => `${km} · ${dur} by car`,
    enRecta: (km: string) => `≈ ${km} as the crow flies`,
    sinPunto: 'No point on the map: the listing has no coordinates',
    restSinPunto: 'Suggested restaurant, no point on the map',
    dormirQue: 'Suggested lodging · you start here',
    comerQue: (lugar: string) => `Where to eat · ${lugar}`,
    paradaN: (n: number) => `Stop ${n}`,
    verPlan: 'See my full plan',
    abrirDia: 'Open this day in Google Maps',
    abrirTodo: 'Open the towns in Google Maps',
    leyenda: 'What each icon means',
    acercar: 'Zoom in',
    alejar: 'Zoom out',
    atribucion: '© OpenStreetMap contributors',
    atribucionTitulo: 'OpenStreetMap map copyright (opens in a new tab)',
    nuevaPestana: '(opens in a new tab)',
    cargandoMapa: 'Loading the map…',
    mapaDe: (dia: string, m: string, n: number, lista: string) =>
      `Route map for ${dia} · ${m}, with ${n} numbered ${n === 1 ? 'point' : 'points'}: ${lista}. The stop list next to the map says the same in text.`,
    sinMapa: 'There are no points to draw this day on the map.',
    sinParadas: 'This day has no stops.',
  },
} as const

export type CatId = 'cafe' | 'aves' | 'cascada' | 'termales' | 'paramo' | 'mirador' | 'comida' | 'dormir' | 'lugar'

export const CATEGORIAS: Record<CatId, { c: string; d: string; es: string; en: string }> = {
  cafe: { c: '#7a4a1e', es: 'Café', en: 'Coffee', d: 'M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3' },
  aves: { c: '#1FAEE3', es: 'Aves', en: 'Birds', d: 'M4 13c3 0 5-2 6-5 1 2 3 3 5 3l5-3-2 4c0 4-3 7-8 7H6l2-3c-2 0-3-1-4-3zM15 9h.01' },
  cascada: { c: '#178cb8', es: 'Cascada', en: 'Waterfall', d: 'M4 4h16M7 4v9M12 4v13M17 4v9M4 20c2-1.5 4-1.5 6 0s4 1.5 6 0 3-1 4 0' },
  termales: { c: '#B30A8E', es: 'Termales', en: 'Hot springs', d: 'M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M8 13c0-2 2-2 2-4s-2-2-2-4M14 13c0-2 2-2 2-4s-2-2-2-4' },
  paramo: { c: '#7C3AED', es: 'Páramo', en: 'Páramo', d: 'M3 19l6-10 4 6 2-3 6 7zM9 9l1.5 2.5' },
  mirador: { c: '#F2912F', es: 'Mirador', en: 'Viewpoint', d: 'M7 4h3l1 7H6zM14 4h3l1 7h-5zM6 11a3 3 0 1 0 6 0M12 11a3 3 0 1 0 6 0M10 7h4' },
  comida: { c: '#E8625B', es: 'Comida', en: 'Food', d: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 0-3 3-3 6h3v12' },
  dormir: { c: '#0d2e16', es: 'Dormir', en: 'Lodging', d: 'M3 18V7M3 13h18v5M3 13V11h7v2M21 13a3 3 0 0 0-3-3h-6v3' },
  lugar: { c: '#4b5b4f', es: 'Otro lugar', en: 'Other place', d: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
}

/** Orden de la leyenda (el genérico solo sale si algún punto lo usa). */
export const ORDEN_LEYENDA: CatId[] = ['cafe', 'aves', 'cascada', 'termales', 'paramo', 'mirador', 'comida', 'dormir']

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Categoría de ícono de una ficha, solo con lo que la ficha trae. Primero el tipo de ficha
 *  (gastronomía / alojamiento), luego palabras específicas del título, luego el tipo del catálogo. */
export function categoriaDe(it: Pick<PlanItem, 'kind' | 'tipo' | 'title'>): CatId {
  if (it.kind === 'alojamiento') return 'dormir'
  if (it.kind === 'gastronomia') return 'comida'
  const t = norm(it.title)
  const tipo = norm(it.tipo)
  if (/\b(aves|ave|birds?|colibri\w*|pajaros?)\b/.test(t)) return 'aves'
  if (/\b(cascadas?|saltos?|chorros?|waterfalls?)\b/.test(t)) return 'cascada'
  if (/paramo/.test(t)) return 'paramo'
  if (/\b(miradores?|torre|viewpoint|360)\b/.test(t)) return 'mirador'
  if (/termal|aguas calientes|hot spring/.test(t)) return 'termales'
  if (/termal/.test(tipo)) return 'termales'
  if (/cafe|cafet|coffee/.test(tipo)) return 'cafe'
  if (/\b(cafe|cafetal\w*|coffee)\b/.test(t)) return 'cafe'
  return 'lugar'
}
