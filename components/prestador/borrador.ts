'use client'

/* Guardado automático de borradores en localStorage (TER-36).
 * - Todo va en try/catch: si el navegador lo bloquea (modo privado, permisos), el
 *   formulario funciona igual y `guardable` queda en false (no se muestra el aviso).
 * - Solo se guardan textos escritos; los ARCHIVOS nunca se guardan como borrador.
 * - Se lee en un efecto (no al renderizar) para no desajustar la hidratación. */

import { useCallback, useEffect, useRef, useState } from 'react'

export const PREFIJO_BORRADOR = 'ruta-confiable:prestador:borrador:'

/** Borra todos los borradores de este navegador (al salir de la sesión). */
export function borrarTodosLosBorradores() {
  try {
    const claves: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(PREFIJO_BORRADOR)) claves.push(k)
    }
    claves.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* sin acceso: nada que borrar */
  }
}

/** Mezcla lo guardado con los valores iniciales, aceptando solo las llaves y tipos esperados. */
function mezclar<T extends Record<string, string | boolean>>(inicial: T, guardado: unknown): T {
  if (!guardado || typeof guardado !== 'object') return inicial
  const o = guardado as Record<string, unknown>
  const salida: Record<string, string | boolean> = { ...inicial }
  for (const k of Object.keys(inicial)) {
    if (Object.prototype.hasOwnProperty.call(o, k) && typeof o[k] === typeof inicial[k]) salida[k] = o[k] as string | boolean
  }
  return salida as T
}

export function useBorrador<T extends Record<string, string | boolean>>(clave: string, inicial: T) {
  const claveCompleta = PREFIJO_BORRADOR + clave
  const [valor, setValor] = useState<T>(inicial)
  const [guardable, setGuardable] = useState(false)
  const [recuperado, setRecuperado] = useState(false)
  const cargadaPara = useRef<string | null>(null)
  const inicialRef = useRef(inicial)
  inicialRef.current = inicial

  // Cargar (y recargar si cambia la clave).
  useEffect(() => {
    let v = inicialRef.current
    let hay = false
    try {
      const raw = localStorage.getItem(claveCompleta)
      if (raw) {
        v = mezclar(inicialRef.current, JSON.parse(raw))
        hay = JSON.stringify(v) !== JSON.stringify(inicialRef.current)
      }
      setGuardable(true)
    } catch {
      setGuardable(false)
    }
    cargadaPara.current = claveCompleta
    setRecuperado(hay)
    setValor(v)
  }, [claveCompleta])

  // Guardar con un pequeño retraso.
  useEffect(() => {
    if (cargadaPara.current !== claveCompleta) return
    const t = setTimeout(() => {
      try {
        if (JSON.stringify(valor) === JSON.stringify(inicialRef.current)) localStorage.removeItem(claveCompleta)
        else localStorage.setItem(claveCompleta, JSON.stringify(valor))
      } catch {
        /* bloqueado: se sigue sin borrador */
      }
    }, 400)
    return () => clearTimeout(t)
  }, [claveCompleta, valor])

  /** Borra el borrador (cuando ya se guardó de verdad). */
  const limpiar = useCallback(() => {
    try {
      localStorage.removeItem(claveCompleta)
    } catch {
      /* nada */
    }
  }, [claveCompleta])

  return { valor, setValor, limpiar, guardable, recuperado }
}
