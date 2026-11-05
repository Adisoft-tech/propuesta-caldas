'use client'

import { useEffect, useMemo, useState } from 'react'
import { Fingerprint, Layers, ArrowUpRight, RotateCcw } from 'lucide-react'
import {
  CRITERIOS, DOCS, MODULOS, NIVELES, afirmaciones, criteriosDe, evaluar, hoyISO, huella,
  type DocId, type Expediente, type ModuloId,
} from '@/lib/sellos'
import { NivelBarra, NivelPill, NIVEL_ESTILO } from './ui'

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

  return (
    <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      {/* ------------------------------------------------ entradas */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cloud/55">1 · Módulos a los que se postula</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {MODULOS.map((m) => {
              const on = modulos.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModulos((a) => (a.length === 1 && on ? a : toggle(a, m.id)))}
                  aria-pressed={on}
                  className={`rounded-full border px-3.5 py-1.5 text-[0.8rem] font-semibold transition ${
                    on ? 'border-transparent text-white' : 'border-black/[0.12] bg-white text-cloud/70 hover:border-black/25'
                  }`}
                  style={on ? { backgroundColor: m.color } : undefined}
                >
                  {m.nombre}
                </button>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cloud/55">2 · Documentos que ya tiene</p>
            <button
              type="button"
              onClick={reiniciar}
              className="inline-flex items-center gap-1 text-[0.72rem] font-semibold text-cloud/55 hover:text-accent"
            >
              <RotateCcw className="h-3 w-3" /> Reiniciar
            </button>
          </div>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {docsVisibles.map((d) => {
              const ms = moduloDeDoc(d)
              return (
                <li key={d}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-black/[0.07] px-2.5 py-2 text-[0.78rem] leading-snug transition hover:border-accent/40 has-[:checked]:border-accent/50 has-[:checked]:bg-accent/[0.05]">
                    <input
                      type="checkbox"
                      checked={docs.includes(d)}
                      onChange={() => setDocs((a) => toggle(a, d))}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#2F7D14]"
                    />
                    <span className="min-w-0">
                      <span className="block text-ink">{DOCS[d]}</span>
                      {ms.length > 1 && (
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-accent/10 px-1.5 py-0.5 text-[0.6rem] font-bold text-accent">
                          <Layers className="h-2.5 w-2.5" /> sirve en {ms.length} módulos
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cloud/55">3 · Lo que solo declara (sin documento)</p>
          <div className="mt-2 space-y-3">
            {MODULOS.filter((m) => modulos.includes(m.id)).map((m) => (
              <div key={m.id}>
                <p className="text-[0.72rem] font-bold" style={{ color: m.color }}>{m.nombre}</p>
                <ul className="mt-1 space-y-1">
                  {criteriosDe(m.id).map((c) => (
                    <li key={c.id}>
                      <label className="flex cursor-pointer items-center gap-2 text-[0.78rem] text-cloud/80">
                        <input
                          type="checkbox"
                          checked={decl.includes(c.id)}
                          onChange={() => setDecl((a) => toggle(a, c.id))}
                          className="h-4 w-4 accent-[#2F7D14]"
                        />
                        {c.texto}
                        {c.critico && <span className="rounded bg-black/[0.06] px-1 text-[0.58rem] font-bold uppercase text-cloud/55">crítico</span>}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-black/[0.08] bg-white p-4">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cloud/55">4 · Auditoría de muestreo aprobada</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {MODULOS.filter((m) => modulos.includes(m.id)).map((m) => {
              const on = aud.includes(m.id)
              return (
                <label
                  key={m.id}
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-black/[0.12] px-3 py-1.5 text-[0.78rem] font-semibold text-cloud/80 has-[:checked]:border-accent/50 has-[:checked]:bg-accent/[0.07] has-[:checked]:text-accent"
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setAud((a) => toggle(a, m.id))}
                    className="h-4 w-4 accent-[#2F7D14]"
                  />
                  {m.nombre}
                </label>
              )
            })}
          </div>
          <p className="mt-2 text-[0.72rem] leading-snug text-cloud/60">
            La auditoría solo eleva a “Verificado” lo que ya está documentado: no sustituye los documentos.
          </p>
        </div>
      </div>

      {/* ------------------------------------------------ resultado */}
      <div className="lg:sticky lg:top-4 lg:self-start">
        <div className="rounded-2xl border border-accent/25 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-lg text-ink">Sello calculado</p>
            <NivelPill n={ev.nivelGlobal} />
          </div>
          <p className="mt-0.5 text-[0.72rem] text-cloud/60">Nivel global = el más bajo de los módulos elegidos.</p>

          <ul className="mt-3 space-y-3">
            {ev.modulos.map((m) => {
              const mod = MODULOS.find((x) => x.id === m.modulo)!
              return (
                <li key={m.modulo}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.82rem] font-bold" style={{ color: mod.color }}>{mod.nombre}</span>
                    <span className={`text-[0.7rem] font-bold ${NIVEL_ESTILO[m.nivel].text}`}>
                      {m.nivel} · {NIVELES[m.nivel].nombre}
                    </span>
                  </div>
                  <div className="mt-1"><NivelBarra n={m.nivel} /></div>
                  {m.falta.length > 0 && (
                    <p className="mt-1.5 flex items-start gap-1 text-[0.72rem] leading-snug text-cloud/65">
                      <ArrowUpRight className="mt-[1px] h-3 w-3 shrink-0 text-accent" />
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
            <div className="rounded-xl bg-accent/[0.06] p-3">
              <p className="font-display text-2xl text-accent">{ev.reutilizacion.documentos}</p>
              <p className="text-[0.68rem] leading-snug text-cloud/65">documentos presentados</p>
            </div>
            <div className="rounded-xl bg-accent/[0.06] p-3">
              <p className="font-display text-2xl text-accent">{ev.reutilizacion.criteriosCubiertos}</p>
              <p className="text-[0.68rem] leading-snug text-cloud/65">criterios que cubren</p>
            </div>
          </div>
          {ev.reutilizacion.entreModulos.length > 0 && (
            <p className="mt-2 text-[0.72rem] leading-snug text-cloud/65">
              <Layers className="mr-1 inline h-3 w-3 text-accent" />
              {ev.reutilizacion.entreModulos.length} documento(s) acreditan criterios de varios módulos: se presentan una sola vez.
            </p>
          )}
        </div>

        <div className="mt-4 rounded-2xl border border-black/[0.08] bg-white p-4">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-accent">Lo que este sello sí afirma</p>
          {af.si.length === 0 ? (
            <p className="mt-1 text-[0.78rem] text-cloud/60">Nada todavía: sin evidencia revisada no hay afirmación pública.</p>
          ) : (
            <ul className="mt-1 space-y-1">
              {af.si.map((a) => (
                <li key={a.texto} className="text-[0.78rem] leading-snug text-ink">
                  ✓ {a.texto} <span className="text-cloud/50">({NIVELES[a.tier].nombre})</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-magenta">Lo que no afirma</p>
          <ul className="mt-1 space-y-1">
            {af.no.slice(0, 5).map((t) => (
              <li key={t} className="text-[0.74rem] leading-snug text-cloud/65">– {t}</li>
            ))}
            {af.no.length > 5 && <li className="text-[0.72rem] text-cloud/50">… y {af.no.length - 5} más</li>}
          </ul>
        </div>

        <div className="mt-4 rounded-2xl border border-black/[0.08] bg-white p-4">
          <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-cloud/55">
            <Fingerprint className="h-3.5 w-3.5" /> Huella del expediente (SHA-256)
          </p>
          <p className="mt-1 break-all font-mono text-[0.68rem] leading-snug text-cloud/70">{hash || '…'}</p>
          <p className="mt-1 text-[0.7rem] leading-snug text-cloud/55">
            Cambia con cualquier modificación de documentos, declaraciones o auditorías. Es lo que hace el sello verificable por terceros.
          </p>
        </div>
      </div>
    </div>
  )
}
