/* Ilustraciones propias (SVG) para las opciones del onboarding.
   Hechas por Adisoft para este demo: formas planas con la paleta de la marca.
   Son decorativas (aria-hidden): el texto de cada opción ya dice lo mismo. */

import type { ReactNode } from 'react'

const G = '#2F7D14'
const G2 = '#4FA524'
const G3 = '#BFE3A5'
const SUN = '#FFC318'
const PINK = '#FF41A9'
const BROWN = '#7A4B1E'
const BLUE = '#1E88C7'
const INK = '#1D1F1B'
const SKIN = '#F2C9A0'
const CREAM = '#FFF6DA'

function Person({ x, y, s = 1, c = G, cane = false, pack = false }: { x: number; y: number; s?: number; c?: string; cane?: boolean; pack?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {pack && <rect x={-9} y={2} width={7} height={13} rx={2.5} fill={BROWN} />}
      <circle cx={0} cy={-8} r={5} fill={SKIN} />
      <path d="M-7 18 v-14 a7 7 0 0 1 14 0 v14 z" fill={c} />
      <rect x={-5} y={18} width={4} height={9} rx={1.5} fill={INK} opacity={0.75} />
      <rect x={1} y={18} width={4} height={9} rx={1.5} fill={INK} opacity={0.75} />
      {cane && <path d="M9 6 v21" stroke={BROWN} strokeWidth={2} strokeLinecap="round" />}
    </g>
  )
}

function Hills({ low = false }: { low?: boolean }) {
  return (
    <>
      <path d={low ? 'M0 46 Q16 38 32 44 T64 42 V64 H0z' : 'M0 44 Q14 32 28 42 T64 36 V64 H0z'} fill={G3} />
      <path d={low ? 'M0 54 Q20 48 40 53 T64 51 V64 H0z' : 'M0 54 Q20 44 40 52 T64 48 V64 H0z'} fill={G2} opacity={0.7} />
    </>
  )
}

const ART: Record<string, ReactNode> = {
  /* ---- ¿Con quién viajas? ---- */
  solo: (<><circle cx={48} cy={14} r={6} fill={SUN} /><Hills /><Person x={30} y={26} s={1.05} pack /></>),
  pareja: (<><circle cx={14} cy={14} r={5} fill={SUN} /><Hills low /><Person x={22} y={26} c={G} /><Person x={42} y={26} c={PINK} /><path d="M32 12 c-3-5-9-1-5 4 l5 5 5-5 c4-5-2-9-5-4z" fill={PINK} transform="scale(.8) translate(8 3)" /></>),
  familia: (<><Hills low /><Person x={20} y={24} c={G} /><Person x={44} y={24} c={BLUE} /><Person x={32} y={33} s={0.62} c={SUN} /></>),
  amigos: (<><circle cx={52} cy={12} r={5} fill={SUN} /><Hills low /><Person x={16} y={26} s={0.9} c={G} /><Person x={32} y={26} s={0.9} c={PINK} /><Person x={48} y={26} s={0.9} c={BLUE} /></>),
  silver: (<><circle cx={50} cy={13} r={6} fill={SUN} /><Hills low /><g><circle cx={28} cy={18} r={5} fill={SKIN} /><path d="M23 17 a5 5 0 0 1 10 0 v-1 a5 6 0 0 0 -10 0z" fill="#D9D9D4" /><path d="M21 44 v-14 a7 7 0 0 1 14 0 v14z" fill={G} /><rect x={23} y={44} width={4} height={9} rx={1.5} fill={INK} opacity={0.75} /><rect x={29} y={44} width={4} height={9} rx={1.5} fill={INK} opacity={0.75} /><path d="M40 33 v20 M40 33 q0-3 3-3" stroke={BROWN} strokeWidth={2.2} fill="none" strokeLinecap="round" /></g></>),

  /* ---- Ritmo ---- */
  tranquilo: (<><rect x={18} y={30} width={28} height={18} rx={6} fill={CREAM} stroke={BROWN} strokeWidth={2.5} /><path d="M46 34 h4 a5 5 0 0 1 0 10 h-4" fill="none" stroke={BROWN} strokeWidth={2.5} /><path d="M26 24 q-3-4 0-8 M34 24 q-3-4 0-8 M42 24 q-3-4 0-8" stroke={G2} strokeWidth={2.2} fill="none" strokeLinecap="round" /><rect x={14} y={48} width={36} height={4} rx={2} fill={BROWN} opacity={0.5} /></>),
  equilibrado: (<><path d="M6 48 Q20 20 32 34 T58 20" fill="none" stroke={G3} strokeWidth={5} strokeLinecap="round" /><circle cx={12} cy={42} r={5} fill={G} /><circle cx={32} cy={33} r={5} fill={SUN} /><circle cx={56} cy={21} r={5} fill={PINK} /></>),
  intenso: (<><path d="M6 50 L18 24 L28 40 L40 14 L58 46" fill="none" stroke={G3} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /><circle cx={6} cy={50} r={4} fill={G} /><circle cx={18} cy={24} r={4} fill={SUN} /><circle cx={28} cy={40} r={4} fill={BLUE} /><circle cx={40} cy={14} r={4} fill={PINK} /><path d="M52 8 l-6 12 h6 l-4 10 10-14 h-7z" fill={SUN} /></>),
  pausado: (<><rect x={10} y={40} width={44} height={5} rx={2.5} fill={BROWN} /><rect x={14} y={45} width={4} height={10} rx={1.5} fill={BROWN} /><rect x={46} y={45} width={4} height={10} rx={1.5} fill={BROWN} /><rect x={10} y={30} width={44} height={6} rx={3} fill={G2} /><circle cx={32} cy={16} r={7} fill={SUN} opacity={0.9} /></>),
  moderado: (<><path d="M4 46 Q20 26 32 38 T60 26" fill="none" stroke={G3} strokeWidth={5} strokeLinecap="round" /><circle cx={14} cy={40} r={5} fill={G} /><circle cx={50} cy={29} r={5} fill={PINK} /></>),

  /* ---- Esfuerzo ---- */
  suave: (<><circle cx={48} cy={14} r={6} fill={SUN} /><path d="M0 48 Q32 38 64 48 V64 H0z" fill={G2} /><path d="M10 56 Q32 46 54 56" stroke={CREAM} strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray="1 6" /></>),
  moderado_e: (<><path d="M0 50 L22 24 L36 40 L48 28 L64 50 V64 H0z" fill={G2} /><path d="M22 24 l-5 7 h10z M48 28 l-4 6 h8z" fill="#fff" opacity={0.85} /></>),
  exigente: (<><path d="M0 56 L26 10 L40 34 L50 22 L64 56 V64 H0z" fill={G} /><path d="M26 10 l-7 12 h14z" fill="#fff" opacity={0.9} /><path d="M26 10 V2" stroke={INK} strokeWidth={2} /><path d="M26 2 h9 l-3 3 3 3 h-9z" fill={PINK} /></>),

  /* ---- Alojamiento ---- */
  pueblo: (<><rect x={8} y={26} width={22} height={28} rx={2} fill={CREAM} stroke={BROWN} strokeWidth={2} /><rect x={34} y={20} width={22} height={34} rx={2} fill={SUN} opacity={0.85} stroke={BROWN} strokeWidth={2} /><path d="M6 26 L19 14 L32 26z" fill={PINK} /><rect x={13} y={32} width={5} height={6} fill={BLUE} /><rect x={21} y={32} width={5} height={6} fill={BLUE} /><rect x={39} y={26} width={5} height={6} fill={BLUE} /><rect x={47} y={26} width={5} height={6} fill={BLUE} /><rect x={42} y={42} width={7} height={12} fill={BROWN} /></>),
  finca: (<><circle cx={50} cy={13} r={6} fill={SUN} /><Hills low /><rect x={20} y={30} width={26} height={20} fill={CREAM} stroke={BROWN} strokeWidth={2} /><path d="M17 31 L33 17 L49 31z" fill={BROWN} /><rect x={29} y={38} width={8} height={12} fill={G} /><circle cx={9} cy={38} r={6} fill={G} /><rect x={8} y={42} width={2.5} height={10} fill={BROWN} /></>),
  indiferente: (<><rect x={6} y={30} width={20} height={22} rx={2} fill={CREAM} stroke={BROWN} strokeWidth={2} /><path d="M4 30 L16 19 L28 30z" fill={PINK} /><rect x={38} y={32} width={20} height={20} fill={CREAM} stroke={BROWN} strokeWidth={2} /><path d="M35 33 L48 22 L61 33z" fill={BROWN} /><path d="M27 14 h10 M33 10 l4 4 -4 4" stroke={G} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>),

  /* ---- Sabores ---- */
  tradicional: (<><path d="M10 34 h44 a22 18 0 0 1 -44 0z" fill={CREAM} stroke={BROWN} strokeWidth={2.5} /><path d="M20 28 q-3-5 0-9 M32 28 q-3-5 0-9 M44 28 q-3-5 0-9" stroke={G2} strokeWidth={2.2} fill="none" strokeLinecap="round" /><circle cx={24} cy={40} r={3} fill={SUN} /><circle cx={34} cy={43} r={3} fill={PINK} /><circle cx={42} cy={39} r={3} fill={G} /></>),
  dulce: (<><path d="M14 36 h36 l-4 18 h-28z" fill={PINK} opacity={0.85} /><path d="M12 36 a20 14 0 0 1 40 0z" fill={CREAM} stroke={BROWN} strokeWidth={2} /><circle cx={32} cy={19} r={3.5} fill="#D7263D" /><path d="M22 28 h2 M32 26 h2 M42 28 h2" stroke={PINK} strokeWidth={2.5} strokeLinecap="round" /></>),
  cafe: (<><rect x={14} y={28} width={30} height={22} rx={7} fill={CREAM} stroke={BROWN} strokeWidth={2.5} /><path d="M44 32 h3 a5 5 0 0 1 0 10 h-3" fill="none" stroke={BROWN} strokeWidth={2.5} /><ellipse cx={29} cy={29} rx={13} ry={3} fill={BROWN} /><path d="M22 22 q-3-4 0-8 M30 22 q-3-4 0-8" stroke={G2} strokeWidth={2.2} fill="none" strokeLinecap="round" /><ellipse cx={50} cy={52} rx={5} ry={3.4} fill={BROWN} transform="rotate(-25 50 52)" /></>),
  todo: (<><circle cx={32} cy={36} r={17} fill={CREAM} stroke={BROWN} strokeWidth={2.5} /><circle cx={32} cy={36} r={9} fill="none" stroke={BROWN} strokeWidth={1.5} opacity={0.5} /><path d="M52 8 l2 5 5 2 -5 2 -2 5 -2-5 -5-2 5-2z" fill={SUN} /><path d="M10 12 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5-3.5 -3.5-1.5 3.5-1.5z" fill={PINK} /></>),

  /* ---- Transporte ---- */
  propio: (<><path d="M6 44 v-8 l8-2 6-10 h24 l8 10 6 2 v8z" fill={G} /><path d="M21 26 h10 v8 h-14z M35 26 h8 l5 8 h-13z" fill="#CFEFF7" /><circle cx={18} cy={46} r={6} fill={INK} /><circle cx={18} cy={46} r={2.4} fill="#ccc" /><circle cx={48} cy={46} r={6} fill={INK} /><circle cx={48} cy={46} r={2.4} fill="#ccc" /></>),
  publico: (<><rect x={8} y={14} width={48} height={32} rx={7} fill={SUN} /><rect x={13} y={20} width={11} height={10} rx={2} fill="#CFEFF7" /><rect x={27} y={20} width={11} height={10} rx={2} fill="#CFEFF7" /><rect x={41} y={20} width={10} height={10} rx={2} fill="#CFEFF7" /><rect x={8} y={34} width={48} height={3} fill={BROWN} opacity={0.4} /><circle cx={20} cy={48} r={5.5} fill={INK} /><circle cx={44} cy={48} r={5.5} fill={INK} /></>),
  operador: (<><Person x={24} y={28} c={G} /><path d="M40 12 v30" stroke={BROWN} strokeWidth={2.5} strokeLinecap="round" /><path d="M40 12 h16 l-4 5 4 5 h-16z" fill={PINK} /><path d="M6 56 Q30 48 58 56" stroke={G3} strokeWidth={4} fill="none" strokeLinecap="round" /></>),

  /* ---- Silver: movilidad ---- */
  'mov-libre': (<><circle cx={50} cy={13} r={6} fill={SUN} /><Hills /><Person x={30} y={25} c={G} pack /></>),
  'mov-pendientes': (<><path d="M0 52 L30 52 L58 30 V64 H0z" fill={G3} /><path d="M30 52 L58 30" stroke={G} strokeWidth={3} /><circle cx={14} cy={44} r={9} fill="none" stroke="#D7263D" strokeWidth={3} /><path d="M8 50 L20 38" stroke="#D7263D" strokeWidth={3} /><path d="M34 22 h20 M44 16 v12" stroke="none" /></>),
  'mov-apoyo': (<><circle cx={50} cy={13} r={6} fill={SUN} /><Hills low /><g><circle cx={24} cy={22} r={5} fill={SKIN} /><path d="M17 46 v-14 a7 7 0 0 1 14 0 v14z" fill={BLUE} /><rect x={19} y={46} width={4} height={9} rx={1.5} fill={INK} opacity={0.75} /><rect x={25} y={46} width={4} height={9} rx={1.5} fill={INK} opacity={0.75} /><path d="M36 34 v21 M36 34 q0-3 3-3" stroke={BROWN} strokeWidth={2.2} fill="none" strokeLinecap="round" /><path d="M46 36 v19 M56 36 v19 M46 36 h10 M46 45 h10" stroke={INK} strokeWidth={1.8} fill="none" opacity={0.6} /></g></>),
  'pausas-si': (<><rect x={10} y={34} width={44} height={5} rx={2.5} fill={BROWN} /><rect x={14} y={39} width={4} height={12} rx={1.5} fill={BROWN} /><rect x={46} y={39} width={4} height={12} rx={1.5} fill={BROWN} /><rect x={10} y={24} width={44} height={6} rx={3} fill={G2} /><path d="M12 14 q20-8 40 0" stroke={G3} strokeWidth={4} fill="none" strokeLinecap="round" /></>),
  'pausas-no': (<><path d="M6 44 Q22 28 36 38 T60 24" fill="none" stroke={G3} strokeWidth={6} strokeLinecap="round" /><path d="M8 44 Q22 30 36 38 T58 26" fill="none" stroke={G} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="1 5" /></>),
  'traslados-cortos': (<><circle cx={20} cy={34} r={8} fill={G} /><circle cx={44} cy={34} r={8} fill={PINK} /><path d="M28 34 h8" stroke={INK} strokeWidth={2.5} strokeLinecap="round" /><path d="M14 18 h36" stroke={SUN} strokeWidth={3} strokeLinecap="round" /></>),
  'traslados-libre': (<><circle cx={9} cy={36} r={6} fill={G} /><circle cx={55} cy={36} r={6} fill={PINK} /><path d="M16 36 h32" stroke={INK} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 6" /><path d="M24 24 Q32 14 40 24" stroke={SUN} strokeWidth={3} fill="none" strokeLinecap="round" /></>),
  acc: (<><circle cx={32} cy={32} r={22} fill={G} opacity={0.12} /><circle cx={32} cy={14} r={4.5} fill={G} /><path d="M20 24 h24 M32 24 v14 M32 38 l-8 14 M32 38 l8 14" stroke={G} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>),
}

/** Id alternos (el mismo id puede significar cosas distintas según la pregunta). */
const ALIAS: Record<string, string> = { 'esfuerzo:moderado': 'moderado_e', 'ritmo:moderado': 'moderado', 'silver-ritmo:moderado': 'moderado' }

export function hasArt(group: string, id: string): boolean {
  return !!(ALIAS[`${group}:${id}`] ?? (ART[id] ? id : null))
}

export default function OptionArt({
  group,
  id,
  className = 'h-full w-full',
}: {
  group: string
  id: string
  className?: string
}) {
  const key = ALIAS[`${group}:${id}`] ?? id
  const art = ART[key]
  if (!art) return null
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden focusable="false">
      {art}
    </svg>
  )
}
