'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  CalendarCheck, Check, CircleAlert, Download, LoaderCircle, Lock, Mail, MessageCircle, Printer, RefreshCw, Send,
} from 'lucide-react'
import type { PlanResponse } from '@/lib/plan'
import { hoyISO } from '@/lib/sellos'
import type { Lang, X } from './textos'
import { ajustarDia, aniosDisponibles, diasDelMes, errorDeCorreo, fechaDeSelectores, type FechaSel } from './envioValidar'

/* ============================================================================
 * Formulario "Aprueba y lleva tu plan" (TER-58)
 * ----------------------------------------------------------------------------
 * Pensado para personas con poca práctica digital, desde un celular:
 *  - rótulos de 16 px en minúscula, campos de 52 px, casilla con área de 52 px;
 *  - errores junto al campo, con ícono y texto, asociados con aria-describedby;
 *  - fecha con tres selectores (día / mes / año) en vez de <input type="date">;
 *  - aviso de privacidad junto al correo, que dice SOLO lo que hace /api/enviar:
 *    usa el correo para enviar el plan y lo entrega el proveedor de correo; no lo
 *    guarda en una base de datos (el detalle, incl. el límite de 24 h en memoria,
 *    está en /privacidad);
 *  - éxito con "revisa Spam", reenviar y compartir por WhatsApp.
 * ==========================================================================*/

/** Los textos que ya existían en el diccionario `t` de DemoExperience. */
type TextosPanel = {
  approveTitle: string
  approveSub: string
  sendEmail: string
  sending: string
  noProviderTitle: string
  noProviderBody: string
  downloadIcs: string
  sendErr: string
  sendErrLimite: string
  sendErrFirma: string
}

type Estado =
  | { s: 'idle' }
  | { s: 'sending' }
  | { s: 'ok'; email: string; ics: string | null }
  | { s: 'no-provider'; ics: string | null }
  | { s: 'error'; reason?: string }

function b64ToBlob(b64: string, type: string): Blob {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

const CAMPO =
  'h-[3.25rem] w-full rounded-xl border-2 bg-white px-4 text-base text-cen-texto outline-none transition focus:border-cen-verde focus-visible:ring-2 focus-visible:ring-cen-foco'
const BOTON_SEC =
  'inline-flex min-h-[3rem] cursor-pointer items-center justify-center gap-2 rounded-full border border-cen-verde bg-white px-5 py-2.5 text-[0.95rem] font-semibold text-cen-verde-hover transition hover:bg-cen-verde/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2 focus-visible:ring-offset-cen-papel disabled:cursor-not-allowed disabled:opacity-60'

export default function EnvioPlan({
  plan, lang, T, X, openLabel, onOpenPlan, onWhatsApp, onEnviado,
}: {
  plan: PlanResponse
  lang: Lang
  T: TextosPanel
  X: X
  openLabel: string
  onOpenPlan: () => void
  /** Comparte por WhatsApp con el enlace permanente al plan (flujo de useCompartir). */
  onWhatsApp: () => void
  /** Si se pasa, al enviarse el correo se avisa y la pantalla de éxito la muestra quien llama. */
  onEnviado?: (info: { email: string; ics: string | null }) => void
}) {
  const uid = useId()
  const id = (k: string) => `${uid}-${k}`
  const hoy = hoyISO()

  const [email, setEmail] = useState('')
  const [nombre, setNombre] = useState('')
  const [tocado, setTocado] = useState(false)
  const [intentado, setIntentado] = useState(false)
  const [conFecha, setConFecha] = useState(false)
  const [sel, setSel] = useState<FechaSel>({ dia: '', mes: '', anio: '' })
  const [estado, setEstado] = useState<Estado>({ s: 'idle' })
  const [correoRechazado, setCorreoRechazado] = useState(false)
  const [reenvio, setReenvio] = useState<'idle' | 'enviando' | 'ok' | 'error'>('idle')

  const refCorreo = useRef<HTMLInputElement>(null)
  const refDia = useRef<HTMLSelectElement>(null)
  const refTitulo = useRef<HTMLParagraphElement>(null)

  const errCorreoId = errorDeCorreo(email)
  const verErrCorreo = ((tocado || intentado) && errCorreoId) || (correoRechazado && !errCorreoId)
  const textoErrCorreo =
    correoRechazado && !errCorreoId
      ? X.envioErrCorreoServidor
      : errCorreoId === 'vacio'
        ? X.envioErrVacio
        : errCorreoId === 'sin-arroba'
          ? X.envioErrArroba
          : X.envioErrFormato

  const fecha = conFecha ? fechaDeSelectores(sel, hoy) : null
  // Una fecha completa pero imposible o pasada se avisa enseguida; "incompleta" solo tras intentar enviar.
  const motivoFecha = fecha && !fecha.ok && (intentado || fecha.motivo !== 'incompleta') ? fecha.motivo : null
  const textoErrFecha =
    motivoFecha === 'incompleta'
      ? X.envioErrFechaIncompleta
      : motivoFecha === 'no-existe'
        ? X.envioErrFechaNoExiste
        : motivoFecha === 'pasada'
          ? X.envioErrFechaPasada
          : ''

  const anios = aniosDisponibles(hoy)
  const diasMax = sel.mes && sel.anio ? diasDelMes(Number(sel.mes), Number(sel.anio)) : 31

  /* Al llegar el "¡Listo!", el foco pasa al título: lectores de pantalla y teclado lo anuncian. */
  useEffect(() => {
    if (estado.s !== 'ok') return
    if (onEnviado) onEnviado({ email: estado.email, ics: estado.ics })
    else refTitulo.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.s])

  const bajarIcs = (b64: string) => {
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
      /* sin descarga: queda el plan para llevar */
    }
  }

  /** Llama a /api/enviar. Sirve para el primer envío y para reenviar. */
  const llamar = async () => {
    const res = await fetch('/api/enviar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        plan,
        email: email.trim(),
        nombre: nombre.trim() || undefined,
        fechaInicio: fecha && fecha.ok ? fecha.iso : null,
        lang,
      }),
    })
    return (await res.json().catch(() => null)) as
      | { ok: boolean; enviado: boolean; reason?: string; ics?: string | null }
      | null
  }

  const enviar = async () => {
    setTocado(true)
    setIntentado(true)
    if (errorDeCorreo(email)) {
      refCorreo.current?.focus()
      return
    }
    if (conFecha && !fechaDeSelectores(sel, hoy).ok) {
      refDia.current?.focus()
      return
    }
    setEstado({ s: 'sending' })
    setReenvio('idle')
    try {
      const data = await llamar()
      if (data?.enviado) setEstado({ s: 'ok', email: email.trim(), ics: data.ics ?? null })
      else if (data?.reason === 'sin-proveedor') setEstado({ s: 'no-provider', ics: data.ics ?? null })
      else if (data?.reason === 'email') {
        setCorreoRechazado(true)
        setEstado({ s: 'idle' })
        refCorreo.current?.focus()
      } else setEstado({ s: 'error', reason: data?.reason })
    } catch {
      setEstado({ s: 'error' })
    }
  }

  const reenviar = async () => {
    if (estado.s !== 'ok') return
    setReenvio('enviando')
    try {
      const data = await llamar()
      setReenvio(data?.enviado ? 'ok' : 'error')
    } catch {
      setReenvio('error')
    }
  }

  /* -------------------------------------------------------------- éxito */
  if (estado.s === 'ok') {
    return (
      <div className="rounded-2xl border border-cen-verde/40 bg-cen-seleccion px-4 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cen-verde text-white" aria-hidden>
            <Check className="h-6 w-6" strokeWidth={3} />
          </span>
          <div className="min-w-0">
            <p ref={refTitulo} tabIndex={-1} className="font-display text-xl text-cen-texto outline-none">
              {X.envioOkTitulo}
            </p>
            <p className="mt-1 break-words text-base text-cen-texto">{X.envioOkA(estado.email)}</p>
          </div>
        </div>

        <p className="mt-3 flex items-start gap-2 rounded-xl bg-white px-3.5 py-3 text-base leading-snug text-cen-texto">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-cen-verde-hover" aria-hidden /> {X.envioOkSpam}
        </p>

        <div role="status" aria-live="polite" className="min-h-[1.5rem]">
          {reenvio === 'ok' && <p className="mt-2 text-[0.95rem] font-medium text-cen-verde-hover">{X.envioReenviado}</p>}
          {reenvio === 'error' && (
            <p className="mt-2 flex items-start gap-1.5 text-[0.95rem] font-medium text-rose-700">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {T.sendErrLimite}
            </p>
          )}
        </div>

        <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <button type="button" onClick={onOpenPlan} className={BOTON_SEC}>
            <Printer className="h-5 w-5" aria-hidden /> {openLabel}
          </button>
          {estado.ics && (
            <button type="button" onClick={() => bajarIcs(estado.ics!)} className={BOTON_SEC}>
              <CalendarCheck className="h-5 w-5" aria-hidden /> {T.downloadIcs}
            </button>
          )}
          <button type="button" onClick={reenviar} disabled={reenvio === 'enviando'} className={BOTON_SEC}>
            {reenvio === 'enviando' ? (
              <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="h-5 w-5" aria-hidden />
            )}{' '}
            {reenvio === 'enviando' ? T.sending : X.envioReenviar}
          </button>
          <button type="button" onClick={onWhatsApp} className={BOTON_SEC}>
              <MessageCircle className="h-5 w-5" aria-hidden /> {X.envioWhatsapp}
            </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setEstado({ s: 'idle' })
            setEmail('')
            setTocado(false)
            setIntentado(false)
            setReenvio('idle')
          }}
          className="mt-3 inline-flex min-h-[2.75rem] w-full cursor-pointer items-center justify-center text-[0.95rem] font-semibold text-cen-texto underline underline-offset-4 hover:text-cen-verde-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco"
        >
          {X.envioOtroCorreo}
        </button>
      </div>
    )
  }

  /* --------------------------------------------------------- formulario */
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void enviar()
      }}
    >
      <h2 className="m-0 font-display text-[1.75rem] font-black leading-tight text-cen-texto">{T.approveTitle}</h2>
      <p className="mb-0 mt-1 text-lg leading-snug text-cen-suave">{T.approveSub}</p>

      <div className="mt-4 space-y-4">
        {/* Correo */}
        <div>
          <label htmlFor={id('correo')} className="block text-base font-semibold text-cen-texto">
            {X.envioCorreo}
          </label>
          <p id={id('correo-ayuda')} className="mt-0.5 text-sm text-cen-suave">
            {X.envioCorreoAyuda}
          </p>
          <input
            ref={refCorreo}
            id={id('correo')}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setCorreoRechazado(false)
            }}
            onBlur={() => setTocado(true)}
            placeholder="nombre@correo.com"
            aria-invalid={verErrCorreo ? true : undefined}
            aria-describedby={`${id('correo-ayuda')}${verErrCorreo ? ` ${id('correo-error')}` : ''} ${id('privacidad')}`}
            className={`${CAMPO} mt-1.5 ${verErrCorreo ? 'border-rose-600' : 'border-cen-campo'}`}
          />
          {verErrCorreo && (
            <p id={id('correo-error')} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[0.95rem] font-medium text-rose-700">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {textoErrCorreo}
            </p>
          )}
        </div>

        {/* Aviso de privacidad, junto al correo */}
        <div id={id('privacidad')} className="flex items-start gap-3 rounded-xl bg-cen-seleccion px-3.5 py-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-cen-verde-hover" aria-hidden />
          <div className="min-w-0 text-sm leading-snug text-cen-texto">
            <p className="font-semibold">{X.envioPrivTitulo}</p>
            <p className="mt-0.5">{X.envioPrivCorto}</p>
            <a
              href="/privacidad#correo"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex min-h-[2.25rem] items-center font-semibold text-cen-verde-hover underline underline-offset-4 hover:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco"
            >
              {X.envioPrivLink}
            </a>
          </div>
        </div>

        {/* Nombre */}
        <div>
          <label htmlFor={id('nombre')} className="block text-base font-semibold text-cen-texto">
            {X.envioNombre}
          </label>
          <p id={id('nombre-ayuda')} className="mt-0.5 text-sm text-cen-suave">
            {X.envioNombreAyuda}
          </p>
          <input
            id={id('nombre')}
            name="nombre"
            type="text"
            autoComplete="name"
            maxLength={40}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            aria-describedby={id('nombre-ayuda')}
            className={`${CAMPO} mt-1.5 border-cen-campo`}
          />
        </div>

        {/* Fechas (opcional) */}
        <div>
          <label className="flex min-h-[3.25rem] cursor-pointer items-start gap-3 rounded-xl border border-black/[0.14] bg-cen-verde/[0.04] px-3.5 py-3">
            <input
              type="checkbox"
              checked={conFecha}
              onChange={(e) => setConFecha(e.target.checked)}
              aria-describedby={id('fechas-ayuda')}
              className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer accent-[#2F7D14]"
            />
            <span className="min-w-0">
              <span className="block text-base font-semibold text-cen-texto">{X.envioFechasPregunta}</span>
              <span id={id('fechas-ayuda')} className="mt-0.5 block text-sm leading-snug text-cen-suave">
                {X.envioFechasAyuda}
              </span>
            </span>
          </label>

          {conFecha && (
            <fieldset className="mt-3 min-w-0 border-0 p-0" aria-describedby={motivoFecha ? id('fecha-error') : undefined}>
              <legend className="mb-1.5 text-base font-semibold text-cen-texto">{X.envioFechaLegend}</legend>
              <div className="grid grid-cols-[1fr_1.7fr_1.2fr] gap-2">
                <div>
                  <label htmlFor={id('dia')} className="block text-sm font-semibold text-cen-texto">
                    {X.envioDia}
                  </label>
                  <select
                    ref={refDia}
                    id={id('dia')}
                    value={sel.dia}
                    onChange={(e) => setSel((p) => ({ ...p, dia: e.target.value }))}
                    aria-invalid={motivoFecha ? true : undefined}
                    className={`${CAMPO} mt-1 ${motivoFecha ? 'border-rose-600' : 'border-cen-campo'}`}
                  >
                    <option value="">{X.envioDia}</option>
                    {Array.from({ length: diasMax }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={id('mes')} className="block text-sm font-semibold text-cen-texto">
                    {X.envioMes}
                  </label>
                  <select
                    id={id('mes')}
                    value={sel.mes}
                    onChange={(e) => setSel((p) => ajustarDia({ ...p, mes: e.target.value }))}
                    aria-invalid={motivoFecha ? true : undefined}
                    className={`${CAMPO} mt-1 ${motivoFecha ? 'border-rose-600' : 'border-cen-campo'}`}
                  >
                    <option value="">{X.envioMes}</option>
                    {X.envioMeses.map((m, i) => (
                      <option key={m} value={i + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={id('anio')} className="block text-sm font-semibold text-cen-texto">
                    {X.envioAnio}
                  </label>
                  <select
                    id={id('anio')}
                    value={sel.anio}
                    onChange={(e) => setSel((p) => ajustarDia({ ...p, anio: e.target.value }))}
                    aria-invalid={motivoFecha ? true : undefined}
                    className={`${CAMPO} mt-1 ${motivoFecha ? 'border-rose-600' : 'border-cen-campo'}`}
                  >
                    <option value="">{X.envioAnio}</option>
                    {anios.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {motivoFecha && (
                <p id={id('fecha-error')} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[0.95rem] font-medium text-rose-700">
                  <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {textoErrFecha}
                </p>
              )}
            </fieldset>
          )}
        </div>
      </div>

      {/* Sin proveedor de correo: se ofrece lo que sí se puede hacer */}
      {estado.s === 'no-provider' && (
        <div role="status" className="mt-4 rounded-xl border border-sun/50 bg-sun/[0.14] px-3.5 py-3">
          <p className="text-base font-semibold text-[#5C4600]">{estado.ics ? T.noProviderTitle : X.envioSinCorreoTitulo}</p>
          <p className="mt-0.5 text-[0.95rem] leading-snug text-[#5C4600]">{estado.ics ? T.noProviderBody : X.envioSinCorreoCuerpo}</p>
          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {estado.ics && (
              <button type="button" onClick={() => bajarIcs(estado.ics!)} className={BOTON_SEC}>
                <Download className="h-5 w-5" aria-hidden /> {T.downloadIcs}
              </button>
            )}
            <button type="button" onClick={onOpenPlan} className={BOTON_SEC}>
              <Printer className="h-5 w-5" aria-hidden /> {openLabel}
            </button>
            <button type="button" onClick={onWhatsApp} className={BOTON_SEC}>
              <MessageCircle className="h-5 w-5" aria-hidden /> {X.envioWhatsapp}
            </button>
          </div>
        </div>
      )}

      {/* Error al enviar: con una salida alternativa */}
      {estado.s === 'error' && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3">
          <p className="flex items-start gap-1.5 text-base font-medium text-rose-800">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            {estado.reason === 'limite' ? T.sendErrLimite : estado.reason === 'firma' ? T.sendErrFirma : T.sendErr}
          </p>
          <p className="mt-1 text-[0.95rem] text-rose-800">{X.envioFalloWhatsapp}</p>
          <button type="button" onClick={onWhatsApp} className={`${BOTON_SEC} mt-2.5`}>
            <MessageCircle className="h-5 w-5" aria-hidden /> {X.envioWhatsapp}
          </button>
        </div>
      )}

      <button
        type="submit"
        disabled={estado.s === 'sending'}
        className="mt-5 inline-flex min-h-[3.25rem] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-cen-verde px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-cen-verde-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2 focus-visible:ring-offset-cen-papel"
      >
        {estado.s === 'sending' ? (
          <>
            <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden /> {T.sending}
          </>
        ) : (
          <>
            <Send className="h-5 w-5" aria-hidden /> {T.sendEmail}
          </>
        )}
      </button>
    </form>
  )
}
