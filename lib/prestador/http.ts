/* ============================================================================
 * PORTAL DEL PRESTADOR — códigos HTTP de los errores del portal (TER-36)
 * ==========================================================================*/

import type { CodigoError } from './tipos.ts'

const ESTADOS: Record<CodigoError, number> = {
  apagado: 503,
  'sin-sesion': 401,
  'sin-consentimiento': 403,
  'sin-ficha': 409,
  'codigo-invalido': 400,
  'demasiados-intentos': 429,
  'correo-invalido': 400,
  invalido: 400,
  'archivo-invalido': 415,
  'archivo-grande': 413,
  'no-permitido': 403,
  'no-encontrado': 404,
  interno: 500,
}

export const estadoHttp = (codigo: CodigoError): number => ESTADOS[codigo] ?? 500
