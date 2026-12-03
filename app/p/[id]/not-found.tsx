import { MARCA } from '@/lib/marca'
import Isotipo from '@/components/marca/Isotipo'

/* Enlace de plan que no existe o está incompleto (404 real). Sin saber el idioma de quien lo abre, va en los dos. */
export default function NoEncontrado() {
  return (
    <div className="min-h-screen bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Isotipo className="h-10 w-10" />
          <p className="font-display text-lg text-ink">{MARCA.nombre}</p>
        </div>
        <h1 className="mt-8 font-display text-3xl leading-tight text-ink">Este plan no está disponible</h1>
        <p className="mt-3 text-[1.125rem] leading-relaxed text-ink">
          El enlace puede estar incompleto o el plan ya no existe. Pídele a quien te lo envió que lo comparta de nuevo, o arma
          uno nuevo.
        </p>
        <p className="mt-3 text-base leading-relaxed text-cloud/85">
          This plan is not available. The link may be incomplete or the plan no longer exists.
        </p>
        <a
          href="/"
          className="mt-6 inline-flex min-h-[3rem] w-full items-center justify-center rounded-full bg-accent px-6 py-3 text-base font-semibold text-white"
        >
          Armar mi propio plan / Build my own plan
        </a>
      </div>
    </div>
  )
}
