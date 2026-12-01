import { NextResponse } from 'next/server'
import { lecturaVolcan } from '@/lib/seguridad'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/* Última lectura válida del boletín semanal del SGC (volcán Nevado del Ruiz),
 * desde el almacén que actualiza el cron diario (app/api/cron/sgc). No consulta
 * al SGC en la petición. `vigente: false` si el boletín tiene más de 9 días. */
export async function GET() {
  return NextResponse.json(await lecturaVolcan())
}
