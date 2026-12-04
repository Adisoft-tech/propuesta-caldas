'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { CATEGORIAS, type CatId } from './mapaTextos'

/* Dibujo del «Mapa del recorrido»: Leaflet + teselas de OpenStreetMap.
   Solo se carga en el navegador (next/dynamic, ssr:false, desde MapaRecorrido).
   Accesibilidad: el mapa es una ayuda visual; la lista de paradas es el camino principal.
   Por eso no tiene foco de teclado propio (keyboard:false, sin control de atribución ni de
   zoom de Leaflet) y los botones de zoom y la atribución los pone MapaRecorrido como HTML
   normal, fuera del role="img". */

export type PuntoMapa = { lat: number; lng: number; cat: CatId; num: number }

export type MapaApi = { zoomIn: () => void; zoomOut: () => void }

const VERDE = '#0a7a31'

function pinHtml(cat: CatId, num: number): string {
  const c = CATEGORIAS[cat]
  return (
    `<svg width="48" height="56" viewBox="-24 -52 48 56" aria-hidden="true" focusable="false" style="display:block;overflow:visible">` +
    `<ellipse cx="0" cy="1" rx="7" ry="2.5" fill="rgba(13,46,22,.35)"/>` +
    `<path d="M0 0 C-14 -16 -16 -22 -16 -30 A16 16 0 1 1 16 -30 C16 -22 14 -16 0 0z" fill="${c.c}" stroke="#fff" stroke-width="2.5"/>` +
    `<g transform="translate(-10 -40) scale(0.85)"><path d="${c.d}" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    `<circle cx="14" cy="-42" r="9.5" fill="#fff" stroke="#15241a" stroke-width="1.5"/>` +
    `<text x="14" y="-38" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="12" font-weight="800" fill="#15241a">${num}</text>` +
    `</svg>`
  )
}

export default function MapaLeaflet({
  puntos,
  linea,
  aproximada,
  apiRef,
}: {
  puntos: PuntoMapa[]
  /** Línea de la ruta [lat, lng]; si es null se unen los puntos en línea recta. */
  linea: [number, number][] | null
  /** true = la línea es recta/provisional: se dibuja punteada. */
  aproximada: boolean
  apiRef: { current: MapaApi | null }
}) {
  const el = useRef<HTMLDivElement>(null)
  const mapa = useRef<L.Map | null>(null)
  const capa = useRef<L.LayerGroup | null>(null)
  const ajustar = useRef<() => void>(() => {})

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!el.current || mapa.current) return
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tactil = window.matchMedia('(pointer: coarse)').matches
    const m = L.map(el.current, {
      zoomControl: false,
      attributionControl: false,
      keyboard: false,
      scrollWheelZoom: false,
      boxZoom: false,
      // En pantallas táctiles el mapa no captura el dedo: así no estorba al desplazar la página.
      dragging: !tactil,
      touchZoom: false,
      doubleClickZoom: !tactil,
      zoomSnap: 0.5,
      fadeAnimation: !quieto,
      zoomAnimation: !quieto,
      markerZoomAnimation: !quieto,
      center: [5.07, -75.52],
      zoom: 9,
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18 }).addTo(m)
    L.control.scale({ position: 'bottomright', imperial: false, maxWidth: 140 }).addTo(m)
    capa.current = L.layerGroup().addTo(m)
    mapa.current = m
    apiRef.current = { zoomIn: () => m.zoomIn(), zoomOut: () => m.zoomOut() }

    const ro = new ResizeObserver(() => {
      m.invalidateSize()
      ajustar.current()
    })
    ro.observe(el.current)
    return () => {
      ro.disconnect()
      apiRef.current = null
      m.remove()
      mapa.current = null
      capa.current = null
    }
  }, [apiRef])

  // Dibujar la ruta y los pines cada vez que cambia el día.
  useEffect(() => {
    const m = mapa.current
    const g = capa.current
    if (!m || !g) return
    g.clearLayers()
    const trazo: [number, number][] = linea && linea.length >= 2 ? linea : puntos.map((p) => [p.lat, p.lng])
    if (trazo.length >= 2) {
      const dash = aproximada ? '2 10' : undefined
      L.polyline(trazo, { color: '#fff', weight: 9, opacity: 0.95, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(g)
      L.polyline(trazo, { color: VERDE, weight: aproximada ? 4 : 5, dashArray: dash, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(g)
    }
    for (const p of puntos) {
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: 'mapa-pin', html: pinHtml(p.cat, p.num), iconSize: [48, 56], iconAnchor: [24, 52] }),
        keyboard: false,
        interactive: false,
        zIndexOffset: p.num * 10,
      }).addTo(g)
    }
    const ptos = puntos.map((p) => L.latLng(p.lat, p.lng))
    ajustar.current = () => {
      if (ptos.length === 0) return
      if (ptos.length === 1) {
        m.setView(ptos[0]!, 13, { animate: false })
        return
      }
      const b = L.latLngBounds(trazo.length ? trazo : [[ptos[0]!.lat, ptos[0]!.lng]]).extend(ptos[0]!)
      for (const q of ptos) b.extend(q)
      m.fitBounds(b, { paddingTopLeft: [36, 70], paddingBottomRight: [36, 56], maxZoom: 15, animate: false })
    }
    m.invalidateSize()
    ajustar.current()
  }, [puntos, linea, aproximada])

  return <div ref={el} className="h-full w-full" />
}
