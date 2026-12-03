'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Search } from 'lucide-react'
import { buscarComerciosAccion, guardarFichaAccion } from '@/app/prestador/acciones'
import type { ErroresFicha } from '@/app/prestador/validar'
import type { ComercioDirectorio, Vinculo } from '@/lib/prestador/tipos'
import { COMUN, ERRORES, FICHA } from '@/lib/prestador/textos'
import { useBorrador } from './borrador'
import { Alerta, AvisoBorrador, Campo, Pantalla, btnPrimario, btnSecundario, btnTexto, inputClase, tarjeta, textoSuave } from './ui'

type FichaInicial = {
  nombre: string
  tipo: string
  municipio: string
  contacto: string
  rnt: string
  comercioClave: string
  vinculo: Vinculo
}

type Borrador = {
  vista: string // 'buscar' | 'datos'
  nombre: string
  tipo: string
  municipio: string
  contacto: string
  rnt: string
  comercioClave: string
  comercioNombre: string
}

const ORDEN_CAMPOS = ['nombre', 'tipo', 'municipio', 'contacto', 'rnt'] as const

/* Ficha del negocio en dos pantallas: 1) buscar en el directorio (o crear desde cero),
   2) datos. Lo que se escribe se guarda como borrador en este celular. */
export default function FormFicha({ ficha, municipios }: { ficha: FichaInicial | null; municipios: { slug: string; nombre: string }[] }) {
  const router = useRouter()
  const inicial: Borrador = {
    vista: ficha ? 'datos' : 'buscar',
    nombre: ficha?.nombre ?? '',
    tipo: ficha?.tipo ?? '',
    municipio: ficha?.municipio ?? '',
    contacto: ficha?.contacto ?? '',
    rnt: ficha?.rnt ?? '',
    comercioClave: ficha?.comercioClave ?? '',
    comercioNombre: '',
  }
  const { valor: v, setValor, limpiar, guardable } = useBorrador<Borrador>('ficha', inicial)
  const cambiar = (parche: Partial<Borrador>) => setValor((a) => ({ ...a, ...parche }))
  const vista = v.vista === 'datos' ? 'datos' : 'buscar'

  /* ---- búsqueda en el directorio ---- */
  const [texto, setTexto] = useState('')
  const [muniBusqueda, setMuniBusqueda] = useState('')
  const [resultados, setResultados] = useState<ComercioDirectorio[] | null>(null)
  const [errorBusqueda, setErrorBusqueda] = useState('')
  const [buscando, buscar] = useTransition()
  const campoBusqueda = useRef<HTMLInputElement>(null)

  function hacerBusqueda(e: React.FormEvent) {
    e.preventDefault()
    setErrorBusqueda('')
    buscar(async () => {
      try {
        const r = await buscarComerciosAccion(texto, muniBusqueda)
        if (!r.ok) {
          setResultados(null)
          return setErrorBusqueda(r.mensaje)
        }
        setResultados(r.comercios)
      } catch {
        setErrorBusqueda(ERRORES.sinConexion)
      }
    })
  }

  function elegir(c: ComercioDirectorio) {
    cambiar({ vista: 'datos', nombre: c.negocio, tipo: c.categoria, municipio: c.municipio, comercioClave: c.clave, comercioNombre: c.negocio })
  }

  /* ---- guardar ---- */
  const [errores, setErrores] = useState<ErroresFicha>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [sinSesion, setSinSesion] = useState(false)
  const [guardando, guardar] = useTransition()
  const avisoError = useRef<HTMLDivElement>(null)

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErrores({})
    setErrorGeneral('')
    setSinSesion(false)
    guardar(async () => {
      try {
        const r = await guardarFichaAccion({
          nombre: v.nombre,
          tipo: v.tipo,
          municipio: v.municipio,
          contacto: v.contacto,
          rnt: v.rnt,
          comercioClave: v.comercioClave,
        })
        if (r.ok) {
          limpiar() // ya quedó guardado de verdad: el borrador sobra
          router.push(r.ir)
          return
        }
        setErrores(r.errores ?? {})
        setErrorGeneral(r.mensaje ?? '')
        setSinSesion(Boolean(r.sinSesion))
      } catch {
        setErrorGeneral(ERRORES.sinConexion)
      }
    })
  }

  // Tras un error, el foco va al primer campo con problema (o al aviso general).
  useEffect(() => {
    const primero = ORDEN_CAMPOS.find((c) => errores[c])
    if (primero) document.getElementById(`ficha-${primero}`)?.focus()
    else if (errores.comercio || errorGeneral) avisoError.current?.focus()
  }, [errores, errorGeneral])

  /* ============================ pantalla 1: buscar ============================ */
  if (vista === 'buscar') {
    return (
      <Pantalla key="buscar" paso="ficha" titulo={FICHA.tituloBuscar} sub={FICHA.ayudaBuscar}>
        <form onSubmit={hacerBusqueda} noValidate className="space-y-5">
          <Campo id="buscar-texto" label={FICHA.labelBuscar} error={errorBusqueda}>
            {(p) => (
              <input
                {...p}
                ref={campoBusqueda}
                type="search"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                autoComplete="off"
                enterKeyHint="search"
                className={inputClase}
              />
            )}
          </Campo>
          <Campo id="buscar-municipio" label={FICHA.labelMunicipioBuscar} opcional>
            {(p) => (
              <select {...p} value={muniBusqueda} onChange={(e) => setMuniBusqueda(e.target.value)} className={inputClase}>
                <option value="">{FICHA.todosMunicipios}</option>
                {municipios.map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            )}
          </Campo>
          <button type="submit" disabled={buscando} className={btnPrimario}>
            {buscando ? (
              <>
                <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {FICHA.buscando}
              </>
            ) : (
              <>
                <Search className="h-5 w-5" aria-hidden /> {FICHA.buscar}
              </>
            )}
          </button>
        </form>

        <div aria-live="polite" className="mt-6">
          {resultados && (
            <>
              <p className="font-semibold">{resultados.length === 0 ? FICHA.sinResultados : FICHA.resultados(resultados.length)}</p>
              <ul className="mt-3 space-y-3">
                {resultados.map((c) => (
                  <li key={c.clave} className={tarjeta}>
                    <p className="font-display text-xl leading-snug text-ink">{c.negocio}</p>
                    <p className={`mt-0.5 text-base ${textoSuave}`}>
                      {c.municipioNombre} · {c.categoria}
                    </p>
                    {c.reclamado ? (
                      <div className="mt-3">
                        <Alerta tipo="aviso">{FICHA.yaReclamado}</Alerta>
                      </div>
                    ) : (
                      <button type="button" onClick={() => elegir(c)} aria-label={`${FICHA.esMio}: ${c.negocio}`} className={`${btnSecundario} mt-3`}>
                        {FICHA.esMio}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="mt-6">
          <button type="button" onClick={() => cambiar({ vista: 'datos', comercioClave: '', comercioNombre: '' })} className={btnSecundario}>
            {FICHA.noEncuentro}
          </button>
        </div>
        <AvisoBorrador texto={COMUN.borrador} visible={guardable} />
      </Pantalla>
    )
  }

  /* ============================= pantalla 2: datos ============================ */
  const reclamando = v.comercioClave !== ''
  // Explica el "por confirmar" solo cuando se está reclamando un negocio nuevo (no al editar uno ya reclamado).
  const reclamoNuevo = reclamando && v.comercioClave !== (ficha?.comercioClave ?? '')
  const puedeBuscar = !ficha || ficha.vinculo === 'sin-vincular'
  const volverABuscar = () => cambiar({ vista: 'buscar', comercioClave: '', comercioNombre: '' })

  return (
    <Pantalla key="datos" paso="ficha" titulo={ficha ? FICHA.tituloEditar : FICHA.tituloDatos} sub={FICHA.ayudaDatos}>
      <form onSubmit={enviar} noValidate className="space-y-5">
        {reclamoNuevo && (
          <Alerta tipo="info" titulo={FICHA.reclamoTitulo}>
            {v.comercioNombre && <p className="font-semibold">{FICHA.vinculado(v.comercioNombre)}</p>}
            <p>{FICHA.reclamoTexto}</p>
          </Alerta>
        )}
        {ficha && ficha.vinculo !== 'sin-vincular' && <Alerta tipo="info">{FICHA.vinculo[ficha.vinculo]}</Alerta>}
        {ficha && ficha.vinculo === 'sin-vincular' && !reclamando && <p className={`text-base ${textoSuave}`}>{FICHA.vinculo['sin-vincular']}</p>}

        {(errores.comercio || errorGeneral) && (
          <div ref={avisoError} tabIndex={-1} role="alert" className="outline-none">
            <Alerta tipo="error">
              <p>{errores.comercio ?? errorGeneral}</p>
              {sinSesion && (
                <p className="mt-2">
                  <Link href="/prestador/entrar" className="font-bold underline underline-offset-4">
                    Entrar de nuevo
                  </Link>{' '}
                  (lo que escribiste queda guardado en este celular)
                </p>
              )}
            </Alerta>
          </div>
        )}

        <Campo id="ficha-nombre" label={FICHA.labelNombre} error={errores.nombre}>
          {(p) => (
            <input {...p} type="text" value={v.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} autoComplete="organization" maxLength={160} className={inputClase} />
          )}
        </Campo>

        <Campo id="ficha-tipo" label={FICHA.labelTipo} hint={FICHA.hintTipo} error={errores.tipo}>
          {(p) => <input {...p} type="text" value={v.tipo} onChange={(e) => cambiar({ tipo: e.target.value })} autoComplete="off" maxLength={120} className={inputClase} />}
        </Campo>

        <Campo id="ficha-municipio" label={FICHA.labelMunicipio} error={errores.municipio}>
          {(p) => (
            <select {...p} value={v.municipio} onChange={(e) => cambiar({ municipio: e.target.value })} className={inputClase}>
              <option value="">{FICHA.elegirMunicipio}</option>
              {municipios.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.nombre}
                </option>
              ))}
            </select>
          )}
        </Campo>

        <Campo id="ficha-contacto" label={FICHA.labelContacto} hint={FICHA.hintContacto} error={errores.contacto} opcional>
          {(p) => (
            <input {...p} type="tel" value={v.contacto} onChange={(e) => cambiar({ contacto: e.target.value })} autoComplete="tel" inputMode="tel" maxLength={40} className={inputClase} />
          )}
        </Campo>

        <Campo id="ficha-rnt" label={FICHA.labelRnt} hint={FICHA.hintRnt} error={errores.rnt} opcional>
          {(p) => (
            <input {...p} type="text" value={v.rnt} onChange={(e) => cambiar({ rnt: e.target.value })} autoComplete="off" inputMode="text" autoCapitalize="characters" maxLength={30} className={inputClase} />
          )}
        </Campo>

        <button type="submit" disabled={guardando} className={btnPrimario}>
          {guardando ? (
            <>
              <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {COMUN.guardando}
            </>
          ) : (
            FICHA.guardar
          )}
        </button>

        {puedeBuscar && (
          <div className="flex justify-center">
            <button type="button" onClick={volverABuscar} className={btnTexto}>
              {reclamando ? FICHA.cambiarNegocio : FICHA.tituloBuscar}
            </button>
          </div>
        )}
        <AvisoBorrador texto={COMUN.borrador} visible={guardable} />
      </form>
    </Pantalla>
  )
}
