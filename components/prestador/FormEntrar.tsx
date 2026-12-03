'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { solicitarCodigoAccion, verificarCodigoAccion } from '@/app/prestador/acciones'
import { ENTRAR, ERRORES } from '@/lib/prestador/textos'
import { Alerta, Campo, Pantalla, btnPrimario, btnTexto, inputClase } from './ui'

/* Entrar en dos pantallas: 1) correo, 2) código de 6 números. Una cosa por pantalla.
   El correo vive solo en memoria (nunca en la dirección de la página). */
export default function FormEntrar({ modoPrueba }: { modoPrueba: boolean }) {
  const [vista, setVista] = useState<'correo' | 'codigo'>('correo')
  const [correo, setCorreo] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [codigoPrueba, setCodigoPrueba] = useState<string | undefined>()
  const [pendiente, empezar] = useTransition()
  const campo = useRef<HTMLInputElement>(null)

  // Cuando hay un error, el foco vuelve al campo para corregirlo.
  useEffect(() => {
    if (error) campo.current?.focus()
  }, [error])

  function enviarCorreo(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAviso('')
    empezar(async () => {
      try {
        const r = await solicitarCodigoAccion(correo)
        if (!r.ok) return setError(r.mensaje)
        setCodigoPrueba(r.codigoDePrueba)
        setCodigo('')
        setVista('codigo')
      } catch {
        setError(ERRORES.sinConexion)
      }
    })
  }

  function enviarCodigo(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAviso('')
    empezar(async () => {
      try {
        // Si el código es correcto, la acción redirige (no vuelve aquí).
        const r = await verificarCodigoAccion(correo, codigo)
        if (!r.ok) setError(r.mensaje)
      } catch {
        setError(ERRORES.sinConexion)
      }
    })
  }

  function reenviar() {
    setError('')
    setAviso('')
    empezar(async () => {
      try {
        const r = await solicitarCodigoAccion(correo)
        if (!r.ok) return setError(r.mensaje)
        setCodigoPrueba(r.codigoDePrueba)
        setCodigo('')
        setAviso(ENTRAR.reenviado)
      } catch {
        setError(ERRORES.sinConexion)
      }
    })
  }

  const cargando = (texto: string, normal: string) =>
    pendiente ? (
      <>
        <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden /> {texto}
      </>
    ) : (
      normal
    )

  if (vista === 'correo') {
    return (
      <Pantalla key="correo" paso="entrar" titulo={ENTRAR.tituloCorreo} sub={ENTRAR.ayudaCorreo}>
        <form onSubmit={enviarCorreo} noValidate className="space-y-5">
          {modoPrueba && (
            <Alerta tipo="aviso" titulo={ENTRAR.pruebaTitulo} />
          )}
          <Campo id="correo" label={ENTRAR.labelCorreo} error={error}>
            {(p) => (
              <input
                {...p}
                ref={campo}
                type="email"
                name="correo"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                autoComplete="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={ENTRAR.placeholderCorreo}
                required
                className={inputClase}
              />
            )}
          </Campo>
          <button type="submit" disabled={pendiente} className={btnPrimario}>
            {cargando(ENTRAR.enviando, ENTRAR.enviarCodigo)}
          </button>
        </form>
      </Pantalla>
    )
  }

  return (
    <Pantalla key="codigo" paso="entrar" titulo={ENTRAR.tituloCodigo} sub={ENTRAR.ayudaCodigo(correo)}>
      <form onSubmit={enviarCodigo} noValidate className="space-y-5">
        {modoPrueba && (
          <Alerta tipo="aviso" titulo={ENTRAR.pruebaTitulo}>
            {codigoPrueba && (
              <p>
                {ENTRAR.pruebaCodigo}{' '}
                <strong className="tnum select-all text-2xl tracking-[0.2em]" data-testid="codigo-de-prueba">
                  {codigoPrueba}
                </strong>
              </p>
            )}
          </Alerta>
        )}
        {aviso && (
          <p role="status" className="text-base font-semibold text-accent-hover">
            {aviso}
          </p>
        )}
        <Campo id="codigo" label={ENTRAR.labelCodigo} error={error}>
          {(p) => (
            <input
              {...p}
              ref={campo}
              type="text"
              name="codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              required
              className={`${inputClase} tnum text-center text-3xl font-semibold tracking-[0.35em]`}
            />
          )}
        </Campo>
        <button type="submit" disabled={pendiente} className={btnPrimario}>
          {cargando(ENTRAR.entrando, ENTRAR.entrar)}
        </button>
        <div className="flex flex-col items-center gap-1">
          <button type="button" onClick={reenviar} disabled={pendiente} className={btnTexto}>
            {ENTRAR.reenviar}
          </button>
          <button
            type="button"
            onClick={() => {
              setError('')
              setAviso('')
              setVista('correo')
            }}
            disabled={pendiente}
            className={btnTexto}
          >
            {ENTRAR.cambiarCorreo}
          </button>
        </div>
      </form>
    </Pantalla>
  )
}
