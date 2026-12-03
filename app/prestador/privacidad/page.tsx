import type { Metadata } from 'next'
import { Alerta, Pantalla, tarjeta } from '@/components/prestador/ui'
import { PRIVACIDAD } from '@/lib/prestador/textos'

export const metadata: Metadata = { title: 'Privacidad' }

/* Página PÚBLICA. Borrador: solo describe lo que el portal hace; no afirma cumplimiento legal. */
export default function Page() {
  return (
    <Pantalla titulo={PRIVACIDAD.titulo} volverA="/prestador" volverTexto={PRIVACIDAD.volver}>
      <div className="space-y-4">
        <Alerta tipo="aviso" titulo={PRIVACIDAD.borradorTitulo}>
          {PRIVACIDAD.borradorTexto}
        </Alerta>
        {PRIVACIDAD.secciones.map((s) => (
          <section key={s.t} className={tarjeta}>
            <h2 className="font-display text-xl text-ink">{s.t}</h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-6 marker:text-accent">
              {s.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Pantalla>
  )
}
