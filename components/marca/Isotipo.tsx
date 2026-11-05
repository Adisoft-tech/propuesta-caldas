/* Isotipo de Ruta Confiable (hecho por Adisoft): una ruta que serpentea hacia un
   escudo con visto. Funciona sobre fondo claro y a 16 px. Decorativo por defecto. */
export default function Isotipo({
  className = 'h-8 w-8',
  title,
}: {
  className?: string
  title?: string
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <rect width="40" height="40" rx="10" fill="#0E6B5C" />
      {/* ruta */}
      <path d="M7 31 C12 31 12 22 18 23 C24 24 22 31 28 30" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="0.1 4.6" />
      <path d="M7 31 C12 31 12 22 18 23" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      {/* escudo con visto */}
      <path d="M26 6.5 L33.5 9 V15.5 C33.5 20 30.4 23 26 24.6 C21.6 23 18.5 20 18.5 15.5 V9 Z" fill="#FFC318" />
      <path d="M22.4 15.3 L25.2 18 L30 12.6" fill="none" stroke="#0E6B5C" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
