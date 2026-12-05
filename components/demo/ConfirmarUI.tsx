'use client'

import { useEffect, useRef } from 'react'
import Modal from './Modal'

/* Confirmación de una acción que borra trabajo (reiniciar, quitar la ruta con
   cambios hechos). Pensada para temblor de pulso y toques accidentales: texto
   claro de lo que se pierde, botones grandes y el foco empieza en la opción SEGURA
   ("No, seguir"); Esc, la X y tocar fuera también cancelan. */
export default function ConfirmarDialogo({
  open,
  titulo,
  texto,
  si,
  no,
  cerrar,
  onSi,
  onNo,
}: {
  open: boolean
  titulo: string
  texto: string
  si: string
  no: string
  cerrar: string
  onSi: () => void
  onNo: () => void
}) {
  return (
    <Modal open={open} onClose={onNo} title={titulo} closeLabel={cerrar}>
      <Contenido texto={texto} si={si} no={no} onSi={onSi} onNo={onNo} />
    </Modal>
  )
}

function Contenido({ texto, si, no, onSi, onNo }: { texto: string; si: string; no: string; onSi: () => void; onNo: () => void }) {
  const seguro = useRef<HTMLButtonElement>(null)
  /* El <dialog> se abre después de montar este contenido: se espera un cuadro para que el foco no se pierda. */
  useEffect(() => {
    const id = requestAnimationFrame(() => seguro.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [])
  return (
    <div>
      <p className="text-base leading-relaxed text-cen-texto">{texto}</p>
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse sm:justify-start">
        <button
          ref={seguro}
          type="button"
          onClick={onNo}
          className="inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-full bg-cen-verde px-6 py-3 text-base font-semibold text-white shadow-md transition hover:bg-cen-verde-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cen-foco focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
        >
          {no}
        </button>
        <button
          type="button"
          onClick={onSi}
          className="inline-flex min-h-[52px] cursor-pointer items-center justify-center rounded-full border border-rose-300 bg-white px-6 py-3 text-base font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
        >
          {si}
        </button>
      </div>
    </div>
  )
}
