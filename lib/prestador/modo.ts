/* ============================================================================
 * PORTAL DEL PRESTADOR — en qué modo corre (TER-36)
 * ----------------------------------------------------------------------------
 * Sin imports en tiempo de ejecución a propósito: lo usa también proxy.ts, que no
 * debe cargar nada de next/headers ni de Supabase (el tipo viene de repo.ts).
 *
 *  - 'supabase': hay NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY.
 *  - 'local':    solo desarrollo (NODE_ENV !== 'production' y fuera de Vercel).
 *  - 'apagado':  todo lo demás. En producción, sin Supabase, el portal está apagado
 *                y NUNCA cae al modo local (sus datos y su código de prueba no
 *                tienen ninguna seguridad).
 * ==========================================================================*/

import type { ModoPortal } from './repo.ts'

export type { ModoPortal }

export function modoPortal(): ModoPortal {
  // process.env.X con nombre literal: Next lo sustituye al compilar el proxy.
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return 'supabase'
  if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) return 'local'
  return 'apagado'
}
