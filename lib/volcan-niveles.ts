/* Niveles de alerta del volcán Nevado del Ruiz: definiciones literales del Servicio Geológico
   Colombiano. Módulo puro (sin servidor) para poder usarlo en la interfaz del navegador. */

export type NivelVolcan = 'verde' | 'amarilla' | 'naranja' | 'roja'

export const NIVEL_VOLCAN_INFO: Record<NivelVolcan, { etiqueta: string; significado: string }> = {
  verde: { etiqueta: 'Verde', significado: 'Volcán activo con comportamiento estable.' },
  amarilla: {
    etiqueta: 'Amarilla',
    significado: 'Volcán activo con cambios en el comportamiento del nivel base de los parámetros monitoreados y otras manifestaciones.',
  },
  naranja: { etiqueta: 'Naranja', significado: 'Volcán con cambios importantes en los parámetros monitoreados.' },
  roja: { etiqueta: 'Roja', significado: 'Volcán en erupción.' },
}

export const URL_BOLETINES_SGC = 'https://www2.sgc.gov.co/Noticias/Paginas/Boletines-semanales.aspx'
