/* ============================================================================
 * PORTAL DEL PRESTADOR — errores de uso común (TER-36)
 * ----------------------------------------------------------------------------
 * Mensajes en español sencillo (los ve un prestador), compartidos por las dos
 * implementaciones del repo para que digan lo mismo.
 * ==========================================================================*/

import { fallo } from './tipos.ts'
import type { Resultado } from './tipos.ts'

export const errSinSesion = <T = never>(): Resultado<T> =>
  fallo('sin-sesion', 'Tu sesión terminó. Ingresa de nuevo con tu correo.')

export const errSinConsentimiento = <T = never>(): Resultado<T> =>
  fallo('sin-consentimiento', 'Antes de seguir necesitamos que aceptes el tratamiento de tus datos.')

export const errSinFicha = <T = never>(): Resultado<T> =>
  fallo('sin-ficha', 'Primero completa la ficha de tu negocio.')

export const errComercioReclamado = <T = never>(): Resultado<T> =>
  fallo('no-permitido', 'Ese comercio ya fue reclamado por otra persona. Si es tuyo, escríbenos y lo revisamos contigo.')

export const errFichaConfirmada = <T = never>(): Resultado<T> =>
  fallo('no-permitido', 'Tu comercio ya fue confirmado por Adisoft y no se puede cambiar desde aquí. Escríbenos si necesitas modificarlo.')

export const errComercioInexistente = <T = never>(): Resultado<T> =>
  fallo('invalido', 'No encontramos ese comercio en el directorio. Búscalo de nuevo en la lista.')

export const errCodigoInvalido = <T = never>(): Resultado<T> =>
  fallo('codigo-invalido', 'El código no es correcto o ya venció. Pide uno nuevo.')

export const errTantosIntentos = <T = never>(): Resultado<T> =>
  fallo('demasiados-intentos', 'Hiciste demasiados intentos. Espera unos minutos y pide un código nuevo.')

export const errNoEncontrado = <T = never>(): Resultado<T> =>
  fallo('no-encontrado', 'No encontramos lo que buscas.')

export const errInterno = <T = never>(): Resultado<T> =>
  fallo('interno', 'Algo salió mal de nuestro lado. Intenta de nuevo en unos minutos.')

export const MENSAJE_APAGADO = 'El portal del prestador todavía no está disponible.'
