import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { enlaceAyuda } from '@/components/prestador/Ayuda'
import { Pantalla, btnPrimario, btnSecundario, tarjeta, textoSuave } from '@/components/prestador/ui'
import { AYUDA, AYUDA_PAGINA, CONTACTO_CORREO } from '@/lib/prestador/textos'

export const metadata: Metadata = { title: 'Ayuda' }

export default function Page() {
  const { href, canal } = enlaceAyuda()
  return (
    <Pantalla titulo={AYUDA_PAGINA.titulo} sub={AYUDA_PAGINA.sub} volverA="/prestador" volverTexto={AYUDA_PAGINA.volver}>
      <div className="space-y-3">
        {AYUDA_PAGINA.preguntas.map((q) => (
          <details key={q.p} className="group rounded-3xl border border-black/[0.08] bg-white">
            <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-3 rounded-3xl p-5 text-lg font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40 [&::-webkit-details-marker]:hidden">
              <span>{q.p}</span>
              <ChevronDown className="h-6 w-6 shrink-0 text-accent-hover transition group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
            </summary>
            <p className="px-5 pb-5 text-lg">{q.r}</p>
          </details>
        ))}
      </div>

      <section className={`${tarjeta} mt-8`} aria-labelledby="contacto">
        <h2 id="contacto" className="font-display text-xl text-ink">
          {AYUDA_PAGINA.contactoTitulo}
        </h2>
        <p className="mt-1 text-lg">{AYUDA_PAGINA.contactoTexto}</p>
        <a href={href} {...(canal === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={`${btnPrimario} mt-4`}>
          {AYUDA.boton}
        </a>
        <p className={`mt-3 text-base ${textoSuave}`}>
          {canal === 'whatsapp' ? 'También puedes escribir a ' : 'Escríbenos a '}
          <a className="font-semibold underline underline-offset-4" href={`mailto:${CONTACTO_CORREO}`}>
            {CONTACTO_CORREO}
          </a>
        </p>
      </section>

      <div className="mt-6">
        <Link href="/prestador" className={btnSecundario}>
          {AYUDA_PAGINA.volver}
        </Link>
      </div>
    </Pantalla>
  )
}
