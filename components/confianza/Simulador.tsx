'use client'

import { useEffect, useMemo, useState } from 'react'
import { Fingerprint, Layers, ArrowUpRight, RotateCcw } from 'lucide-react'
import {
  CRITERIOS, DOCS, MODULOS, NIVELES, afirmaciones, criteriosDe, evaluar, hoyISO, huella,
  type DocId, type Expediente, type ModuloId,
} from '@/lib/sellos'
import { NivelEtiquetaTecnica, NivelPasos } from '@/components/cen/niveles'
import { RotuloTecnico, Tarjeta } from '@/components/cen/textos'

/* Simulador: el prestador marca qué documentos tiene, qué solo declara y qué
 * módulos tuvieron auditoría de muestreo; el sello se calcula en vivo con el
 * mismo motor (lib/sellos.ts) que usa la página pública de verificación. */

const HOY = hoyISO()
const ORDEN_DOCS = Object.keys(DOCS) as DocId[]

export default function Simulador() {
  const [modulos, setModulos] = useState<ModuloId[]>(['origen', 'seguridad'])
  const [docs, setDocs] = useState<DocId[]>([])
  const [decl, setDecl] = useState<string[]>([])
  const [aud, setAud] = useState<ModuloId[]>([])
  const [hash, setHash] = useState('')

  const toggle = <T,>(arr: T[], v: T): T[] => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  const exp: Expediente = useMemo(
    () => ({
      id: 'SIMULADOR',
      nombre: 'Prestador de simulación',
      municipio: '—',
      tipo: '—',
      modulos,
      emitido: HOY,
      docs: docs.map((d) => ({ doc: d, fecha: HOY })),
      declaraciones: decl.map((c) => ({ criterio: c, fecha: HOY })),
      auditorias: aud.map((m) => ({ modulo: m, fecha: HOY, auditor: 'Auditor demostrativo' })),
    }),
    [modulos, docs, decl, aud],
  )
  const ev = useMemo(() => evaluar(exp, HOY), [exp])
  const af = useMemo(() => afirmaciones(ev), [ev])

  useEffect(() => {
    let vivo = true
    huella(exp, ev).then((h) => vivo && setHash(h))
    return () => {
      vivo = false
    }
  }, [exp, ev])

  const reiniciar = () => {
    setDocs([])
    setDecl([])
    setAud([])
  }

  /** Documentos relevantes para los módulos elegidos. */
  const docsVisibles = ORDEN_DOCS.filter((d) =>
    CRITERIOS.some((c) => c.acepta.includes(d) && modulos.includes(c.modulo)),
  )
  const moduloDeDoc = (d: DocId) => [
    ...new Set(CRITERIOS.filter((c) => c.acepta.includes(d) && modulos.includes(c.modulo)).map((c) => c.modulo)),
  ]

  const etiquetaCheck =
    'flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-cen-linea bg-white px-3 py-1.5 text-base leading-snug text-cen-cuerpo hover:border-cen-verde has-[:checked]:border-cen-verde has-[:checked]:bg-cen-seleccion'

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      {/* ------------------------------------------------ entradas */}
      <div className="space-y-4">
        <Tarjeta>
          <RotuloTecnico>1 · Módulos a los que se postula</RotuloTecnico>
          <div className="mt-2 flex flex-wrap gap-2">
            {MODULOS.map((m) => {
              const on = modulos.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModulos((a) => (a.length === 1 && on ? a : toggle(a, m.id)))}
                  aria-pressed={on}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 px-4 text-base font-bold transition ${
                    on ? 'border-cen-verde bg-cen-verde text-white' : 'border-cen-campo bg-white text-cen-texto hover:border-cen-verde'
                  }`}
                >
                  {on && <span aria-hidden>✓</span>}
                  {m.nombre}
                </button>
              )
            })}
          </div>
        </Tarjeta>

        <Tarjeta>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <RotuloTecnico>2 · Documentos que ya tiene</RotuloTecnico>
            <button
              type="button"
              onClick={reiniciar}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-base font-bold text-cen-verde-hover underline underline-offset-4 hover:text-cen-bosque"
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> Reiniciar
            </button>
          </div>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {docsVisibles.map((d) => {
              const ms = moduloDeDoc(d)
              return (
                <li key={d}>
                  <label className={`${etiquetaCheck} h-full items-start py-2`}>
                    <input
                      type="checkbox"
                      checked={docs.includes(d)}
                      onChange={() => setDocs((a) => toggle(a, d))}
                      className="cen-check mt-0.5"
                    />
                    <span className="min-w-0">
                      <span className="block text-cen-texto">{DOCS[d]}</span>
                      {ms.length > 1 && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-cen-seleccion px-2 py-0.5 text-sm font-bold text-cen-verde-hover">
                          <Layers className="h-3.5 w-3.5" aria-hidden /> sirve en {ms.length} módulos
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </Tarjeta>

        <Tarjeta>
          <RotuloTecnico>3 · Lo que solo declara (sin documento)</RotuloTecnico>
          <div className="mt-2 space-y-4">
            {MODULOS.filter((m) => modulos.includes(m.id)).map((m) => (
              <fieldset key={m.id}>
                <legend className="text-base font-extrabold text-cen-texto">{m.nombre}</legend>
                <ul className="mt-1 space-y-2">
                  {criteriosDe(m.id).map((c) => (
                    <li key={c.id}>
                      <label className={etiquetaCheck}>
                        <input
                          type="checkbox"
                          checked={decl.includes(c.id)}
                          onChange={() => setDecl((a) => toggle(a, c.id))}
                          className="cen-check"
                        />
                        <span>
                          {c.texto}
                          {c.critico && <span className="ml-2 rounded border border-cen-linea bg-[#f1efe5] px-1.5 text-xs font-extrabold uppercase text-cen-suave">crítico</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ))}
          </div>
        </Tarjeta>

        <Tarjeta>
          <RotuloTecnico>4 · Auditoría de muestreo aprobada</RotuloTecnico>
          <div className="mt-2 flex flex-wrap gap-2">
            {MODULOS.filter((m) => modulos.includes(m.id)).map((m) => {
              const on = aud.includes(m.id)
              return (
                <label key={m.id} className={`${etiquetaCheck} rounded-full pr-4`}>
                  <input type="checkbox" checked={on} onChange={() => setAud((a) => toggle(a, m.id))} className="cen-check" />
                  <span className="font-bold text-cen-texto">{m.nombre}</span>
                </label>
              )
            })}
          </div>
          <p className="mt-2 text-sm leading-snug text-cen-suave">
            La auditoría solo eleva a “Verificado” lo que ya está documentado: no sustituye los documentos.
          </p>
        </Tarjeta>
      </div>

      {/* ------------------------------------------------ resultado */}
      <div className="lg:sticky lg:top-4 lg:self-start">
        <div className="rounded-2xl border-2 border-cen-verde bg-white p-4" role="region" aria-label="Sello calculado">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-lg font-extrabold text-cen-texto">Sello calculado</p>
            <NivelEtiquetaTecnica n={ev.nivelGlobal} />
          </div>
          <p className="mt-0.5 text-sm text-cen-suave">Nivel global = el más bajo de los módulos elegidos.</p>

          <ul className="mt-3 space-y-3">
            {ev.modulos.map((m) => {
              const mod = MODULOS.find((x) => x.id === m.modulo)!
              return (
                <li key={m.modulo}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-extrabold text-cen-texto">{mod.nombre}</span>
                    <span className="text-sm font-bold text-cen-cuerpo">
                      {m.nivel} · {NIVELES[m.nivel].nombre}
                    </span>
                  </div>
                  <div className="mt-1"><NivelPasos n={m.nivel} /></div>
                  {m.falta.length > 0 && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-snug text-cen-cuerpo">
                      <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-cen-verde" aria-hidden />
                      <span>
                        Para subir a {NIVELES[Math.min(3, m.nivel + 1)]!.nombre}: {m.falta.map((c) => c.texto).join('; ')}.
                      </span>
                    </p>
                  )}
                </li>
              )
            })}
          </ul>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-cen-seleccion p-3">
              <p className="font-display text-2xl font-black text-cen-verde-hover">{ev.reutilizacion.documentos}</p>
              <p className="text-sm leading-snug text-cen-cuerpo">documentos presentados</p>
            </div>
            <div className="rounded-xl bg-cen-seleccion p-3">
              <p className="font-display text-2xl font-black text-cen-verde-hover">{ev.reutilizacion.criteriosCubiertos}</p>
              <p className="text-sm leading-snug text-cen-cuerpo">criterios que cubren</p>
            </div>
          </div>
          {ev.reutilizacion.entreModulos.length > 0 && (
            <p className="mt-2 text-sm leading-snug text-cen-cuerpo">
              <Layers className="mr-1 inline h-4 w-4 text-cen-verde" aria-hidden />
              {ev.reutilizacion.entreModulos.length} documento(s) acreditan criterios de varios módulos: se presentan una sola vez.
            </p>
          )}
        </div>

        <Tarjeta className="mt-4">
          <p className="text-xs font-extrabold uppercase tracking-[0.12em] text-cen-verde-hover">Lo que este sello sí afirma</p>
          {af.si.length === 0 ? (
            <p className="mt-1 text-base text-cen-suave">Nada todavía: sin evidencia revisada no hay afirmación pública.</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {af.si.map((a) => (
                <li key={a.texto} className="text-base leading-snug text-cen-texto">
                  ✓ {a.texto} <span className="text-cen-suave">({NIVELES[a.tier].nombre})</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs font-extrabold uppercase tracking-[0.12em] text-cen-aviso-texto">Lo que no afirma</p>
          <ul className="mt-1 space-y-1">
            {af.no.slice(0, 5).map((t) => (
              <li key={t} className="text-base leading-snug text-cen-cuerpo">– {t}</li>
            ))}
            {af.no.length > 5 && <li className="text-base text-cen-suave">… y {af.no.length - 5} más</li>}
          </ul>
        </Tarjeta>

        <Tarjeta className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-cen-suave">
            <Fingerprint className="h-4 w-4" aria-hidden /> Huella del expediente (SHA-256)
          </p>
          <p className="mt-1 break-all font-mono text-sm leading-snug text-cen-cuerpo">{hash || '…'}</p>
          <p className="mt-1 text-sm leading-snug text-cen-suave">
            Cambia con cualquier modificación de documentos, declaraciones o auditorías. Es lo que hace el sello verificable por terceros.
          </p>
        </Tarjeta>
      </div>
    </div>
  )
}
