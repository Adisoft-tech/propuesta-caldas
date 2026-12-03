import Link from 'next/link'
import { ClipboardList, FileUp, Search } from 'lucide-react'
import { Alerta, Pantalla, btnPrimario, btnSecundario, tarjeta, textoSuave } from '@/components/prestador/ui'
import { enlaceAyuda } from '@/components/prestador/Ayuda'
import { CONTACTO_CORREO, INICIO } from '@/lib/prestador/textos'
import { portalEncendido, leerContexto, sesionOpcional } from './contexto'
import { RUTAS, rutaSiguiente } from './flujo'

const ICONOS = [Search, FileUp, ClipboardList]

export default async function Page() {
  // Apagado (así está en producción hoy): solo un aviso y el contacto. Sin formularios.
  if (!(await portalEncendido())) {
    const { href } = enlaceAyuda()
    return (
      <Pantalla titulo={INICIO.apagado.titulo} sub={INICIO.apagado.texto}>
        <div className={tarjeta}>
          <p className="text-lg">{INICIO.apagado.contacto}</p>
          <a href={href} className={`${btnSecundario} mt-4`}>
            {INICIO.apagado.escribir}
          </a>
          <p className={`mt-3 text-base ${textoSuave}`}>{CONTACTO_CORREO}</p>
        </div>
      </Pantalla>
    )
  }

  // Con sesión, el botón principal lleva al paso pendiente.
  const s = await sesionOpcional()
  let destino: string = RUTAS.entrar
  let textoBoton: string = INICIO.entrar
  if (s) {
    try {
      const ctx = await leerContexto(s.repo, s.sesion)
      destino = rutaSiguiente(ctx.estado)
      textoBoton = INICIO.continuar
    } catch {
      /* si algo falla, se ofrece entrar de nuevo */
    }
  }

  return (
    <Pantalla titulo={INICIO.titulo} sub={INICIO.subtitulo}>
      <ul className="space-y-3">
        {INICIO.frases.map((f, i) => {
          const Icon = ICONOS[i]!
          return (
            <li key={f.t} className={`${tarjeta} flex gap-4`}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-tint text-accent-hover">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <div>
                <p className="font-display text-xl text-ink">{f.t}</p>
                <p className={`mt-0.5 text-lg ${textoSuave}`}>{f.d}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-5">
        <Alerta tipo="info">{INICIO.aviso}</Alerta>
      </div>
      <div className="mt-6 space-y-3">
        <Link href={destino} className={btnPrimario}>
          {textoBoton}
        </Link>
        <Link href="/prestador/ayuda" className={btnSecundario}>
          {INICIO.ayuda}
        </Link>
      </div>
    </Pantalla>
  )
}
