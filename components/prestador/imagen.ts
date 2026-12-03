'use client'

/* Reducción de fotos en el navegador antes de subirlas (TER-36).
 * Lado mayor ≤ 1600 px, JPEG calidad ~0,8 (baja a 0,7 y 0,6 si aún pesa más de ~1 MB).
 * Re-codificar quita los metadatos de la foto (incluida la ubicación GPS): por eso
 * SubirDocumento NO reduce las fotos de "ubicación" que ya caben en el límite. */

export const LADO_MAXIMO = 1600
export const OBJETIVO_BYTES = 1_000_000

type Origen = { ancho: number; alto: number; dibujar: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cerrar: () => void }

async function abrir(file: File): Promise<Origen> {
  // Primero createImageBitmap con la orientación de la foto; si no existe, <img>.
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
      return { ancho: bmp.width, alto: bmp.height, dibujar: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h), cerrar: () => bmp.close() }
    } catch {
      /* se intenta con <img> */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return { ancho: img.naturalWidth, alto: img.naturalHeight, dibujar: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h), cerrar: () => URL.revokeObjectURL(url) }
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e
  }
}

const aBlob = (canvas: HTMLCanvasElement, calidad: number) =>
  new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', calidad))

/** Devuelve un JPEG liviano. Lanza si el navegador no pudo leer la imagen. */
export async function reducirFoto(file: File): Promise<Blob> {
  const o = await abrir(file)
  try {
    if (!o.ancho || !o.alto) throw new Error('imagen vacía')
    const escala = Math.min(1, LADO_MAXIMO / Math.max(o.ancho, o.alto))
    const w = Math.max(1, Math.round(o.ancho * escala))
    const h = Math.max(1, Math.round(o.alto * escala))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('sin canvas')
    ctx.fillStyle = '#ffffff' // el JPEG no tiene transparencia (PNG con fondo transparente)
    ctx.fillRect(0, 0, w, h)
    o.dibujar(ctx, w, h)
    let blob: Blob | null = null
    for (const q of [0.8, 0.7, 0.6]) {
      blob = await aBlob(canvas, q)
      if (blob && blob.size <= OBJETIVO_BYTES) break
    }
    if (!blob) throw new Error('no se pudo codificar')
    return blob
  } finally {
    o.cerrar()
  }
}
