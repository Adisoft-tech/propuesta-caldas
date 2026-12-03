import Link from 'next/link'
import type { ReactNode } from 'react'
import { AlertCircle, ArrowLeft, CheckCircle2, Info } from 'lucide-react'
import { PASO_EN_BARRA, TOTAL_PASOS_BARRA } from '@/app/prestador/flujo'
import type { Paso } from '@/app/prestador/flujo'
import { COMUN, PASOS, textoPaso } from '@/lib/prestador/textos'
import TituloPantalla from './TituloPantalla'

/* Piezas de interfaz del portal del prestador. Pensadas para el celular y para
   personas con poca práctica digital: letra grande, botones de 56 px, una acción
   principal por pantalla, errores con texto + ícono (nunca solo color). */

export const btnBase =
  'inline-flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-center text-lg font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F1] disabled:cursor-not-allowed disabled:opacity-60'
export const btnPrimario = `${btnBase} bg-accent text-white shadow-md hover:bg-accent-hover`
export const btnSecundario = `${btnBase} border-2 border-accent bg-white text-accent-hover hover:bg-accent-tint`
export const btnTexto =
  'inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2 text-lg font-semibold text-accent-hover underline underline-offset-4 hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40'

export const inputClase =
  'block min-h-[56px] w-full rounded-2xl border-2 border-[#6B6B6B] bg-white px-4 py-3 text-lg text-ink placeholder:text-[#6B6B6B] focus-visible:border-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 aria-[invalid=true]:border-[#9F1239]'

export const tarjeta = 'rounded-3xl border border-black/[0.08] bg-white p-5 shadow-[0_1px_0_rgba(29,31,27,0.04)]'

/** Texto secundario con contraste suficiente sobre blanco y crema (≥ 4,5:1). */
export const textoSuave = 'text-[#4A4F44]'

/* ------------------------------------------------------------------ progreso */
export function Progreso({ paso }: { paso: number }) {
  return (
    <nav aria-label="Tu progreso" className="mb-5">
      <p className="text-base font-semibold text-accent-hover">{textoPaso(paso, TOTAL_PASOS_BARRA, PASOS[paso - 1] ?? '')}</p>
      <ol className="mt-2 flex gap-1.5">
        {PASOS.map((nombre, i) => {
          const n = i + 1
          return (
            <li key={nombre} aria-current={n === paso ? 'step' : undefined} className={`h-2.5 flex-1 rounded-full ${n < paso ? 'bg-accent' : n === paso ? 'bg-accent-bright' : 'bg-black/15'}`}>
              <span className="sr-only">
                {nombre}
                {n < paso ? ' (listo)' : n === paso ? ' (ahora)' : ''}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/* ------------------------------------------------------------------- pantalla */
export function Pantalla({
  paso,
  titulo,
  sub,
  volverA,
  volverTexto = COMUN.volver,
  children,
}: {
  /** Paso del flujo (para la barra "Paso N de 4"); sin él no hay barra. */
  paso?: Paso
  titulo: ReactNode
  sub?: ReactNode
  volverA?: string
  volverTexto?: string
  children: ReactNode
}) {
  return (
    <div>
      {paso && <Progreso paso={PASO_EN_BARRA[paso]} />}
      {volverA && (
        <Link href={volverA} className="-ml-2 mb-3 inline-flex min-h-[48px] items-center gap-2 rounded-full px-3 text-lg font-semibold text-accent-hover hover:bg-accent-tint focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40">
          <ArrowLeft className="h-5 w-5" aria-hidden /> {volverTexto}
        </Link>
      )}
      <TituloPantalla>{titulo}</TituloPantalla>
      {sub && <p className={`mt-2 text-lg leading-relaxed ${textoSuave}`}>{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  )
}

/* --------------------------------------------------------------------- avisos */
export function Alerta({ tipo = 'info', children, titulo }: { tipo?: 'info' | 'aviso' | 'error' | 'ok'; titulo?: string; children?: ReactNode }) {
  const e = {
    info: { cls: 'border-[#1E88C7]/40 bg-[#E7F2FA] text-[#0B3F63]', Icon: Info },
    aviso: { cls: 'border-[#E8871E]/60 bg-[#FFF3D6] text-[#5E3A00]', Icon: AlertCircle },
    error: { cls: 'border-[#9F1239]/40 bg-[#FFE9EC] text-[#7A0E2C]', Icon: AlertCircle },
    ok: { cls: 'border-accent/40 bg-accent-tint text-[#1D5A0B]', Icon: CheckCircle2 },
  }[tipo]
  return (
    <div className={`flex gap-3 rounded-2xl border-2 p-4 text-base leading-relaxed ${e.cls}`}>
      <e.Icon className="mt-0.5 h-6 w-6 shrink-0" aria-hidden />
      <div className="min-w-0">
        {titulo && <p className="font-bold">{titulo}</p>}
        {children && <div className={titulo ? 'mt-1' : ''}>{children}</div>}
      </div>
    </div>
  )
}

/** Mensaje de error de un campo: texto + ícono, enlazado con aria-describedby. */
export function ErrorCampo({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-2 flex items-start gap-2 text-base font-semibold text-[#9F1239]">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  )
}

/* ---------------------------------------------------------------------- campo */
type PropsInput = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

/** Etiqueta real + ayuda + error asociados al control (aria-describedby / aria-invalid). */
export function Campo({
  id,
  label,
  hint,
  error,
  opcional,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  opcional?: boolean
  children: (p: PropsInput) => ReactNode
}) {
  const desc = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ')
  return (
    <div>
      <label htmlFor={id} className="block text-lg font-semibold text-ink">
        {label}
        {opcional && <span className={`ml-2 text-base font-normal ${textoSuave}`}>{COMUN.opcional}</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className={`mt-1 text-base ${textoSuave}`}>
          {hint}
        </p>
      )}
      <div className="mt-2">{children({ id, ...(desc ? { 'aria-describedby': desc } : {}), ...(error ? { 'aria-invalid': true } : {}) })}</div>
      {error && <ErrorCampo id={`${id}-error`}>{error}</ErrorCampo>}
    </div>
  )
}

/** Aviso discreto de que el borrador se guarda en este celular. */
export function AvisoBorrador({ texto, visible }: { texto: string; visible: boolean }) {
  if (!visible) return null
  return <p className={`mt-4 text-center text-base ${textoSuave}`}>{texto}</p>
}
