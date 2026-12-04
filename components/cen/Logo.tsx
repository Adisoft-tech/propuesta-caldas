/* Logo del rediseño: cuadro con escudo y visto. Verde bosque dentro del flujo; amarillo sobre la foto
   de la portada. Decorativo (el nombre va al lado, en texto). */
export default function Logo({ variante = 'bosque', className = 'h-[42px] w-[42px]' }: { variante?: 'bosque' | 'sol'; className?: string }) {
  const fondo = variante === 'sol' ? '#FFC21A' : '#0D2E16'
  const trazo = variante === 'sol' ? '#0D2E16' : '#FFC21A'
  return (
    <span className={`grid shrink-0 place-content-center rounded-[10px] ${className}`} style={{ background: fondo }} aria-hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={trazo} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    </span>
  )
}
