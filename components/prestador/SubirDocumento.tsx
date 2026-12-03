'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, FileText, FileUp, Loader2, Upload } from 'lucide-react'
import { LIMITE_ARCHIVO_BYTES } from '@/lib/prestador/repo'
import { hoyISO } from '@/lib/sellos'
import type { DocId } from '@/lib/sellos'
import { COMUN, CRITERIO, ERRORES, SUBIR } from '@/lib/prestador/textos'
import { useBorrador } from './borrador'
import { pesoLegible } from './formato'
import { reducirFoto } from './imagen'
import { Alerta, AvisoBorrador, Campo, ErrorCampo, btnPrimario, btnSecundario, inputClase, textoSuave } from './ui'

/* Subir un documento desde el celular (TER-36).
 *  1) Elige el archivo (cámara o galería/PDF) → vista previa.
 *  2) Fechas (emitido, ¿vence?) y número opcional.
 *  - Las fotos se reducen en el navegador (≤ 1600 px, JPEG ~0,8) antes de subir.
 *  - Los PDF se suben tal cual (límite 4 MB).
 *  - Se sube con POST multipart a /api/prestador/documentos. Se usa XMLHttpRequest
 *    (y no fetch) solo porque fetch no informa el avance de la subida.
 *  - Lo escrito se guarda como borrador en este celular; el archivo NO. */

export type OpcionDocumento = {
  tipo: DocId
  nombre: string
  consejo?: string
  /** Etiqueta del campo "número o dato". */
  referencia: string
  /** Otras cosas (criterios de los temas elegidos) que este mismo documento adelanta. */
  adelanta: string[]
  /** Versión actual si ya había uno de este tipo. */
  version: number | null
}

const ACEPTA = 'image/jpeg,image/png,image/webp,application/pdf'
const MIMES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']

type Listo = { blob: Blob; nombre: string; mime: string; bytes: number; esFoto: boolean; vista: string | null; nota: string | null }
type ErrorEnvio = { mensaje: string; codigo?: string }
type ErroresForm = Partial<Record<'archivo' | 'emitido' | 'vence' | 'fechaVence' | 'referencia', string>>

const borradorVacio = { emitido: '', vence: '', fechaVence: '', referencia: '' } // vence: '' | 'si' | 'no'

/** Tipo del archivo; si el celular no lo informa, se deduce por la extensión. */
function tipoDe(f: File): string {
  if (f.type) return f.type === 'image/jpg' ? 'image/jpeg' : f.type
  const ext = f.name.split('.').pop()?.toLowerCase()
  return ext === 'pdf' ? 'application/pdf' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ''
}

function enviarConProgreso(fd: FormData, avance: (p: number) => void): Promise<{ status: number; texto: string }> {
  return new Promise((resolver, rechazar) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/prestador/documentos')
    xhr.timeout = 120_000
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) avance(Math.min(100, Math.round((e.loaded / e.total) * 100)))
    }
    xhr.onload = () => resolver({ status: xhr.status, texto: xhr.responseText })
    xhr.onerror = () => rechazar(new Error('red'))
    xhr.ontimeout = () => rechazar(new Error('tiempo'))
    xhr.send(fd)
  })
}

export default function SubirDocumento({
  opciones,
  tipoInicial,
  abierto,
  volverA,
  volverTexto,
  textoAbrir,
}: {
  opciones: OpcionDocumento[]
  tipoInicial: DocId
  /** Si el formulario aparece abierto o detrás del botón "Subir uno nuevo". */
  abierto: boolean
  volverA: string
  volverTexto: string
  /** Texto del botón que abre el formulario cuando aparece cerrado. */
  textoAbrir: string
}) {
  const router = useRouter()
  const [visible, setVisible] = useState(abierto)
  const [tipo, setTipo] = useState<DocId>(tipoInicial)
  const opcion = opciones.find((o) => o.tipo === tipo) ?? opciones[0]!

  const { valor: d, setValor: setD, limpiar, guardable } = useBorrador('doc:' + tipo, borradorVacio)
  const [hoy, setHoy] = useState('')
  useEffect(() => setHoy(hoyISO()), [])

  const [fuente, setFuente] = useState<File | null>(null)
  const [listo, setListo] = useState<Listo | null>(null)
  const [preparando, setPreparando] = useState(false)
  const [errores, setErrores] = useState<ErroresForm>({})
  const [errorEnvio, setErrorEnvio] = useState<ErrorEnvio | null>(null)
  const [fase, setFase] = useState<'form' | 'subiendo' | 'hecho'>('form')
  const [progreso, setProgreso] = useState(0)
  const [aEnfocar, setAEnfocar] = useState<{ id: string; n: number } | null>(null)
  const exito = useRef<HTMLDivElement>(null)
  const avisoError = useRef<HTMLDivElement>(null)

  /* ---- preparar el archivo (reducir fotos) ---- */
  useEffect(() => {
    if (!fuente) {
      setListo(null)
      return
    }
    let cancelado = false
    let url: string | null = null
    setPreparando(true)
    setErrores((e) => ({ ...e, archivo: undefined }))
    ;(async () => {
      try {
        const mime = tipoDe(fuente)
        if (!MIMES.includes(mime)) throw new Error('tipo')
        if (mime === 'application/pdf') {
          if (fuente.size > LIMITE_ARCHIVO_BYTES) throw new Error('pdf-grande')
          if (!cancelado) setListo({ blob: fuente, nombre: fuente.name || 'documento.pdf', mime, bytes: fuente.size, esFoto: false, vista: null, nota: null })
          return
        }
        // Foto de "ubicación" ya liviana: se sube tal cual para no perder la ubicación (GPS) que trae guardada.
        const conservar = tipo === 'geo' && mime === 'image/jpeg' && fuente.size <= LIMITE_ARCHIVO_BYTES
        let blob: Blob = fuente
        let nota: string | null = null
        if (conservar) {
          nota = SUBIR.fotoOriginalGeo
        } else {
          blob = await reducirFoto(fuente)
          if (tipo === 'geo' && mime === 'image/jpeg') nota = SUBIR.fotoReducidaGeo
        }
        if (blob.size > LIMITE_ARCHIVO_BYTES) throw new Error('foto-grande')
        if (cancelado) return
        url = URL.createObjectURL(blob)
        const base = (fuente.name || 'foto').replace(/\.[^.]+$/, '')
        setListo({
          blob,
          nombre: conservar ? fuente.name || `${base}.jpg` : `${base}.jpg`,
          mime: conservar ? mime : 'image/jpeg',
          bytes: blob.size,
          esFoto: true,
          vista: url,
          nota,
        })
      } catch (e) {
        if (cancelado) return
        const m = e instanceof Error ? e.message : ''
        setListo(null)
        setErrores((x) => ({
          ...x,
          archivo:
            m === 'tipo'
              ? SUBIR.errores.tipoNoPermitido
              : m === 'pdf-grande'
                ? SUBIR.errores.pdfGrande((fuente.size / (1024 * 1024)).toFixed(1).replace('.', ','))
                : m === 'foto-grande'
                  ? SUBIR.errores.fotoGrande
                  : SUBIR.errores.fotoNoLeida,
        }))
      } finally {
        if (!cancelado) setPreparando(false)
      }
    })()
    return () => {
      cancelado = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [fuente, tipo])

  function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = '' // permite volver a elegir el mismo archivo
    if (!f) return
    setErrorEnvio(null)
    setFuente(f)
  }

  function elegirTipo(t: DocId) {
    setTipo(t)
    setErrores({})
    setErrorEnvio(null)
  }

  /* ---- validar y enviar ---- */
  function validar(): ErroresForm {
    const x: ErroresForm = {}
    if (!listo) x.archivo = errores.archivo ?? SUBIR.errores.sinArchivo
    if (!d.emitido) x.emitido = SUBIR.errores.emitidoVacio
    else if (hoy && d.emitido > hoy) x.emitido = SUBIR.errores.emitidoFuturo
    if (d.vence !== 'si' && d.vence !== 'no') x.vence = SUBIR.errores.venceSinElegir
    else if (d.vence === 'si') {
      if (!d.fechaVence) x.fechaVence = SUBIR.errores.venceVacio
      else if (d.emitido && d.fechaVence < d.emitido) x.fechaVence = SUBIR.errores.venceAntes
    }
    if (d.referencia.trim().length > 60) x.referencia = SUBIR.errores.referenciaLarga
    return x
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (fase === 'subiendo' || preparando) return
    const x = validar()
    setErrores(x)
    setErrorEnvio(null)
    const primero = (['archivo', 'emitido', 'vence', 'fechaVence', 'referencia'] as const).find((k) => x[k])
    if (primero || !listo) {
      const id = { archivo: 'archivo-galeria', emitido: 'doc-emitido', vence: 'vence-si', fechaVence: 'doc-fecha-vence', referencia: 'doc-referencia' }[primero ?? 'archivo']
      setAEnfocar({ id, n: Date.now() })
      return
    }

    const fd = new FormData()
    fd.set('tipo', tipo)
    fd.set('emitido', d.emitido)
    if (d.vence === 'si' && d.fechaVence) fd.set('vence', d.fechaVence)
    if (d.referencia.trim()) fd.set('referencia', d.referencia.trim())
    fd.set('archivo', new File([listo.blob], listo.nombre, { type: listo.mime }))

    setFase('subiendo')
    setProgreso(0)
    try {
      const r = await enviarConProgreso(fd, setProgreso)
      let json: unknown = null
      try {
        json = JSON.parse(r.texto)
      } catch {
        /* no era JSON (p. ej. un error del servidor) */
      }
      const res = json as { ok?: unknown; error?: { codigo?: string; mensaje?: string } } | null
      if (res && res.ok === true) {
        limpiar()
        setFuente(null)
        setD(borradorVacio)
        setFase('hecho')
        router.refresh()
        return
      }
      const mensaje =
        typeof res?.error?.mensaje === 'string' && res.error.mensaje
          ? res.error.mensaje
          : r.status === 413
            ? SUBIR.errorGrande
            : r.status === 401
              ? ERRORES.sinSesion
              : SUBIR.errorServidor
      setErrorEnvio({ mensaje, codigo: res?.error?.codigo ?? (r.status === 401 ? 'sin-sesion' : undefined) })
    } catch {
      setErrorEnvio({ mensaje: SUBIR.errorRed })
    }
    setFase('form')
  }

  // El foco se mueve DESPUÉS de pintar: al primer campo con error, al aviso de error de envío o al mensaje de éxito.
  useEffect(() => {
    if (aEnfocar) document.getElementById(aEnfocar.id)?.focus()
  }, [aEnfocar])
  useEffect(() => {
    if (errorEnvio) avisoError.current?.focus()
  }, [errorEnvio])
  useEffect(() => {
    if (fase === 'hecho') exito.current?.focus()
  }, [fase])

  /* ============================== vistas ============================== */
  if (fase === 'hecho') {
    return (
      <div ref={exito} tabIndex={-1} role="status" className="space-y-4 outline-none">
        <Alerta tipo="ok" titulo={SUBIR.exitoTitulo}>
          {SUBIR.exitoNota}
        </Alerta>
        <Link href={volverA} className={btnPrimario}>
          {volverTexto}
        </Link>
      </div>
    )
  }

  if (!visible) {
    return (
      <button type="button" onClick={() => setVisible(true)} className={btnSecundario}>
        <Upload className="h-5 w-5" aria-hidden /> {textoAbrir}
      </button>
    )
  }

  const subiendo = fase === 'subiendo'
  const anuncio = subiendo ? (progreso >= 100 ? SUBIR.subiendoSinPorcentaje : SUBIR.subiendo(Math.floor(progreso / 25) * 25)) : ''

  return (
    <form id="subir" onSubmit={enviar} noValidate className="space-y-6" aria-busy={subiendo}>
      {opciones.length > 1 ? (
        <fieldset disabled={subiendo}>
          <legend className="text-lg font-semibold">{SUBIR.eligeTipo}</legend>
          <div className="mt-3 space-y-2">
            {opciones.map((o) => (
              <label
                key={o.tipo}
                className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-[#6B6B6B] bg-white p-3 has-[:checked]:border-accent has-[:checked]:bg-accent-tint has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/40"
              >
                <input type="radio" name="tipo" value={o.tipo} checked={tipo === o.tipo} onChange={() => elegirTipo(o.tipo)} className="h-6 w-6 shrink-0 accent-[#2F7D14]" />
                <span className="font-semibold">{o.nombre}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="text-lg font-semibold">{opcion.nombre}</p>
      )}

      {opcion.consejo && <Alerta tipo="info">{opcion.consejo}</Alerta>}

      {opcion.adelanta.length > 0 && (
        <div className="rounded-2xl bg-accent-tint p-4 text-base text-[#1D5A0B]">
          <p className="font-bold">{CRITERIO.adelantas}</p>
          <ul className="mt-1 list-disc pl-6">
            {opcion.adelanta.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      {errorEnvio && (
        <div ref={avisoError} tabIndex={-1} role="alert" className="outline-none">
          <Alerta tipo="error">
            <p>{errorEnvio.mensaje}</p>
            {errorEnvio.codigo === 'sin-sesion' && (
              <p className="mt-2">
                <Link href="/prestador/entrar" className="font-bold underline underline-offset-4">
                  Entrar de nuevo
                </Link>
              </p>
            )}
          </Alerta>
        </div>
      )}

      {/* ------------------------------------------------------ 1. archivo */}
      <fieldset disabled={subiendo} className="space-y-3">
        <legend className="font-display text-xl text-ink">{SUBIR.paso1}</legend>
        <p className={`text-base ${textoSuave}`}>{SUBIR.ayudaTipos}</p>

        <div className="grid gap-3">
          <div>
            <input id="archivo-camara" type="file" accept="image/*" capture="environment" onChange={alElegir} className="peer sr-only" />
            <label htmlFor="archivo-camara" className={`${btnSecundario} peer-focus-visible:ring-4 peer-focus-visible:ring-accent/40`}>
              <Camera className="h-5 w-5" aria-hidden /> {SUBIR.tomarFoto}
            </label>
          </div>
          <div>
            <input
              id="archivo-galeria"
              type="file"
              accept={ACEPTA}
              onChange={alElegir}
              aria-describedby={errores.archivo ? 'archivo-error' : undefined}
              aria-invalid={errores.archivo ? true : undefined}
              className="peer sr-only"
            />
            <label htmlFor="archivo-galeria" className={`${btnSecundario} peer-focus-visible:ring-4 peer-focus-visible:ring-accent/40`}>
              <FileUp className="h-5 w-5" aria-hidden /> {listo ? SUBIR.cambiarArchivo : SUBIR.elegirArchivo}
            </label>
          </div>
        </div>

        <div aria-live="polite">
          {preparando && (
            <p className="flex items-center gap-2 text-base font-semibold">
              <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {SUBIR.preparando}
            </p>
          )}
          {errores.archivo && <ErrorCampo id="archivo-error">{errores.archivo}</ErrorCampo>}
          {listo && !preparando && (
            <div className="flex items-center gap-4 rounded-2xl border border-black/10 bg-white p-3">
              {listo.esFoto && listo.vista ? (
                // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:), no hay nada que optimizar
                <img src={listo.vista} alt={SUBIR.previewAlt} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-accent-tint text-accent-hover">
                  <FileText className="h-9 w-9" aria-hidden />
                </span>
              )}
              <p className="min-w-0 break-words text-base font-semibold">{SUBIR.archivoListo(listo.nombre, pesoLegible(listo.bytes))}</p>
            </div>
          )}
          {listo?.nota && !preparando && <p className={`mt-2 text-base ${textoSuave}`}>{listo.nota}</p>}
        </div>
      </fieldset>

      {/* ------------------------------------------------------- 2. fechas */}
      <fieldset disabled={subiendo} className="space-y-5">
        <legend className="font-display text-xl text-ink">{SUBIR.paso2}</legend>

        <Campo id="doc-emitido" label={SUBIR.labelEmitido} hint={SUBIR.hintEmitido} error={errores.emitido}>
          {(p) => (
            <input {...p} type="date" value={d.emitido} max={hoy || undefined} onChange={(e) => setD((a) => ({ ...a, emitido: e.target.value }))} className={inputClase} />
          )}
        </Campo>

        <fieldset aria-describedby={errores.vence ? 'vence-error' : undefined}>
          <legend className="text-lg font-semibold">{SUBIR.labelVence}</legend>
          <div className="mt-2 grid gap-2">
            {(
              [
                ['si', SUBIR.venceSi],
                ['no', SUBIR.venceNo],
              ] as const
            ).map(([valor, texto]) => (
              <label
                key={valor}
                className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-[#6B6B6B] bg-white p-3 has-[:checked]:border-accent has-[:checked]:bg-accent-tint has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent/40"
              >
                <input
                  id={`vence-${valor}`}
                  type="radio"
                  name="vence"
                  value={valor}
                  checked={d.vence === valor}
                  onChange={() => setD((a) => ({ ...a, vence: valor }))}
                  className="h-6 w-6 shrink-0 accent-[#2F7D14]"
                />
                <span className="font-semibold">{texto}</span>
              </label>
            ))}
          </div>
          {errores.vence && <ErrorCampo id="vence-error">{errores.vence}</ErrorCampo>}
        </fieldset>

        {d.vence === 'si' && (
          <div>
            <Campo id="doc-fecha-vence" label={SUBIR.labelFechaVence} hint={SUBIR.hintFechaVence} error={errores.fechaVence}>
              {(p) => (
                <input {...p} type="date" value={d.fechaVence} min={d.emitido || undefined} onChange={(e) => setD((a) => ({ ...a, fechaVence: e.target.value }))} className={inputClase} />
              )}
            </Campo>
            {hoy && d.fechaVence && d.fechaVence < hoy && !errores.fechaVence && <p className={`mt-2 text-base font-semibold text-[#5E3A00]`}>{SUBIR.venceYaPaso}</p>}
          </div>
        )}

        <Campo id="doc-referencia" label={opcion.referencia} hint={SUBIR.hintReferencia} error={errores.referencia} opcional>
          {(p) => (
            <input {...p} type="text" value={d.referencia} onChange={(e) => setD((a) => ({ ...a, referencia: e.target.value }))} autoComplete="off" maxLength={80} className={inputClase} />
          )}
        </Campo>
      </fieldset>

      {/* -------------------------------------------------- enviar / avance */}
      <div>
        {subiendo && (
          <div className="mb-3" aria-hidden>
            <div className="h-3 w-full overflow-hidden rounded-full bg-black/10">
              <div className="h-full rounded-full bg-accent transition-[width] duration-200 motion-reduce:transition-none" style={{ width: `${progreso}%` }} />
            </div>
            <p className="mt-1 text-base font-semibold">{progreso >= 100 ? SUBIR.subiendoSinPorcentaje : SUBIR.subiendo(progreso)}</p>
          </div>
        )}
        <div className="sr-only" role="status" aria-live="polite">
          {anuncio}
        </div>
        <button type="submit" disabled={subiendo || preparando} className={btnPrimario}>
          {subiendo ? (
            <>
              <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {COMUN.guardando}
            </>
          ) : errorEnvio ? (
            SUBIR.reintentar
          ) : (
            <>
              <Upload className="h-5 w-5" aria-hidden /> {SUBIR.boton}
            </>
          )}
        </button>
        <AvisoBorrador texto={COMUN.borrador} visible={guardable} />
      </div>
    </form>
  )
}
