import type { Metadata } from 'next'
import { ArrowLeft, FlaskConical } from 'lucide-react'
import { MARCA } from '@/lib/marca'

export const metadata: Metadata = {
  title: `Tus datos y tu correo · ${MARCA.nombre}`,
  description: 'Qué datos usa el demo, para qué, quién los recibe y cuánto tiempo se conservan. Borrador.',
}

/* ============================================================================
 * Aviso de privacidad del demo — BORRADOR (TER-58)
 * ----------------------------------------------------------------------------
 * Cada frase describe lo que el código hace HOY (app/api/enviar, app/api/plan,
 * lib/ratelimit.ts, lib/progreso.ts). Si ese comportamiento cambia, esta página
 * debe cambiar con él. NO es todavía un aviso formal: falta la revisión de
 * asesoría jurídica (Ley 1581 de 2012) y los datos legales del responsable.
 * ==========================================================================*/

const H2 = 'mt-8 font-display text-2xl text-ink'
const P = 'mt-2 text-base leading-relaxed text-ink'
const LI = 'text-base leading-relaxed text-ink'

export default function Page() {
  return (
    <div className="h-screen overflow-y-auto bg-[radial-gradient(120%_120%_at_50%_-10%,#FBF7F1_0%,#F4EFE9_55%,#EFE7DB_100%)]">
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8 sm:py-12">
        <a href="/" className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-[0.95rem] font-semibold text-accent underline-offset-2 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Volver a {MARCA.nombre}
        </a>

        <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">Tus datos y tu correo</h1>
        <p className="mt-2 text-base leading-relaxed text-cloud/80">
          Aquí te explicamos, en palabras simples, qué pasa con lo que escribes en {MARCA.nombre}.
        </p>

        <p className="mt-5 flex items-start gap-2.5 rounded-xl border border-sun/50 bg-sun/[0.14] px-4 py-3 text-[0.95rem] leading-snug text-[#5C4600]">
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <span>
            <b>Borrador.</b> Esto describe lo que hace el demo hoy. Todavía no lo revisa un abogado y no es el aviso formal que
            exige la Ley 1581 de 2012. No afirmamos que ya cumpla esa ley.
          </span>
        </p>

        <h2 id="correo" className={`${H2} scroll-mt-6`}>Tu correo</h2>
        <p className={P}>Solo lo usamos para enviarte el plan que armaste. No lo usamos para nada más.</p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li className={LI}>
            <b>No lo guardamos en una base de datos.</b> No tenemos una lista de correos.
          </li>
          <li className={LI}>
            <b>Quién lo entrega:</b> un proveedor de correo (Resend). Recibe tu correo y el contenido del plan para poder
            entregarlo, y puede procesarlos en servidores fuera de Colombia. Su manejo de los datos lo rige su propia política.
          </li>
          <li className={LI}>
            <b>Un límite de seguridad:</b> para evitar abusos, nuestro servidor recuerda tu dirección de correo y la dirección
            IP desde la que escribes en su memoria hasta 24 horas, solo para contar cuántos mensajes se piden. Esa memoria se
            borra sola y no es una base de datos.
          </li>
          <li className={LI}>
            <b>Registros técnicos:</b> si el envío falla, el servidor puede anotar el error que devolvió el proveedor, y ese
            error puede incluir la dirección. Esos registros los guarda nuestro servicio de alojamiento (Vercel).
          </li>
          <li className={LI}>
            <b>Tu nombre y la fecha</b> (si los pones) solo se usan para saludarte y armar el calendario del correo. Tampoco se
            guardan.
          </li>
        </ul>

        <h2 className={H2}>Tus respuestas y tu plan</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li className={LI}>
            <b>Se quedan en tu celular o computador.</b> Guardamos tus respuestas, el plan que editas y el tamaño de letra en
            el almacenamiento de tu navegador, para que puedas volver donde quedaste. Se borra a los 7 días, o antes si
            tocas «Reiniciar». No es una cookie y no se envía a ningún servidor para guardarse.
          </li>
          <li className={LI}>
            <b>Para armar el plan</b> tus respuestas (intereses, días, con quién viajas, ritmo, municipios) viajan a nuestro
            servidor, que las usa en el momento para buscar en el catálogo público y no las guarda.
          </li>
          <li className={LI}>
            <b>Si la redacción con inteligencia artificial está activada</b>, un resumen (tus intereses, tus preferencias y
            los lugares del plan, sin tu correo ni tu nombre) se envía a un proveedor de inteligencia artificial (Groq) para
            escribir la introducción. Si no está activada, el texto lo arma el propio programa.
          </li>
        </ul>

        <h2 id="enlace" className={`${H2} scroll-mt-6`}>Cuando compartes tu plan por WhatsApp</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li className={LI}>
            <b>El mensaje lo envías tú</b> desde tu WhatsApp, y tú eliges a quién. Nosotros no vemos a quién se lo mandas ni
            guardamos su número.
          </li>
          <li className={LI}>
            <b>Guardamos una copia del plan</b> (los lugares, los avisos de seguridad y el comercio local), para que se pueda
            abrir desde el enlace. No lleva tu correo, tu nombre ni el de quien viaja, ni teléfonos.
          </li>
          <li className={LI}>
            <b>Cualquiera que tenga el enlace puede ver el plan.</b> No pide registro. Por eso, compártelo solo con quien
            quieras. Los buscadores no deberían listarlo.
          </li>
          <li className={LI}>
            <b>Todavía no se borra solo.</b> La copia se conserva hasta que la borremos a mano. Si quieres que quitemos una,
            escríbenos con el enlace a hello@adisoftco.com.
          </li>
          <li className={LI}>
            <b>El nombre de quien viaja</b> (en el modo acompañante) solo sirve para saludar en el mensaje de WhatsApp. Se
            queda en tu dispositivo y no se envía al servidor.
          </li>
        </ul>

        <h2 className={H2}>Cookies y análisis</h2>
        <p className={P}>
          Este demo no usa cookies ni herramientas de análisis de visitas. Como en cualquier sitio, el servicio de alojamiento
          (Vercel) registra datos técnicos de cada visita, por ejemplo la dirección IP.
        </p>

        <h2 className={H2}>Qué puedes pedirnos</h2>
        <p className={P}>
          Si tienes dudas, o quieres que revisemos si hay algún registro técnico con tu correo, escríbenos a{' '}
          <a href="mailto:hello@adisoftco.com" className="font-semibold text-accent underline underline-offset-4">
            hello@adisoftco.com
          </a>
          . Como no guardamos tu correo en una base de datos, no hay una lista de la que tengamos que borrarte.
        </p>

        <h2 className={H2}>Quién es el responsable</h2>
        <p className={P}>
          Adisoft. La razón social, el NIT y la dirección para notificaciones están pendientes de confirmar y se agregarán
          cuando este aviso se revise.
        </p>

        <p className="mt-10 border-t border-black/10 pt-4 text-sm text-cloud/80">
          Esta página describe el demo y no el portal del prestador, que tiene su propio texto en{' '}
          <a href="/prestador/privacidad" className="font-semibold text-accent underline underline-offset-4">
            /prestador/privacidad
          </a>
          .
        </p>
      </div>
    </div>
  )
}
