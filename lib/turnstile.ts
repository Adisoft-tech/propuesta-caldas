/* Verificación de Cloudflare Turnstile en el servidor (TER-29).
 * Solo se exige si TURNSTILE_SECRET_KEY está configurada; en local el envío
 * funciona sin desafío. https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ */

export function turnstileActivo(): boolean {
  return !!process.env.TURNSTILE_SECRET_KEY
}

export async function verificarTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  const ctrl = new AbortController()
  const to = setTimeout(() => ctrl.abort(), 5000)
  try {
    const form = new URLSearchParams({ secret, response: token })
    if (ip && ip !== 'desconocida') form.set('remoteip', ip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: ctrl.signal,
    })
    if (!res.ok) return false
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  } finally {
    clearTimeout(to)
  }
}
