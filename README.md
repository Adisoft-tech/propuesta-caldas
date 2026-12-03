# Propuesta Caldas — Deck de presentación

Presentación tipo deck (sin scroll, una pantalla por slide) para la propuesta de
Adisoft a la Gobernación de Caldas: capa de IA sobre *Caldas es Natural*.

Construida con **Next.js 16 · React 19 · Tailwind v4 · Framer Motion**, con la
identidad de marca de Adisoft (azul profundo, Bricolage Grotesque + Inter, logo).

Contiene **dos presentaciones** que comparten el mismo motor de deck:

| Ruta | Para quién | Contenido |
|---|---|---|
| `/` | El cliente (Gobernación) | La propuesta: valor, cómo queda la plataforma, precios al final |
| `/equipo` | El equipo Adisoft | Plan de trabajo interno: qué construir, arquitectura, sprints, roles, arranque |

## Ejecutar

```bash
npm install      # ya ejecutado
npm run dev      # http://localhost:3000  (deck del cliente)
                 # http://localhost:3000/equipo  (deck del equipo)
```

Para proyectar: abre en el navegador y presiona **F** para pantalla completa.

### Pruebas de accesibilidad

```bash
npx playwright install chromium   # una vez
npm run test:a11y                 # compila, levanta `next start` y corre axe-core + pruebas de teclado
# con el servidor de desarrollo ya abierto y el Chrome instalado:
BASE_URL=http://localhost:3000 PW_CHANNEL=chrome npm run test:a11y
```

Se corren también en GitHub Actions (`.github/workflows/a11y.yml`). Detalle de lo verificado y guion
para probar con NVDA, VoiceOver y TalkBack: [`docs/accesibilidad-lectores.md`](docs/accesibilidad-lectores.md).

## Navegación

| Acción | Teclas / gestos |
|---|---|
| Siguiente | → · ↓ · Espacio · Enter · rueda abajo · swipe |
| Anterior | ← · ↑ · rueda arriba · swipe |
| Primer / último slide | Inicio / Fin |
| Pantalla completa | F |
| Ir a un slide | clic en los puntos inferiores |

## Estructura

- `app/` — layout (fuentes + tema), `page.tsx` monta el `Deck`.
- `components/deck/Deck.tsx` — controlador: navegación, transiciones, chrome.
- `components/ui/` — `SlideShell` (layout + fondo ambiental + orquestación de
  entrada) y `primitives.tsx` (logo, kicker, tarjetas, cifras animadas).
- `components/slides/` — un archivo por slide, registrados en `index.ts`.
- `lib/motion.ts` — tokens de animación compartidos.

El contenido cumple las reglas de la propuesta: sin datos inventados, límite de
alcance declarado (no cotiza / no reserva) y cifras económicas auditables.

## Capa de gastronomía y economía del visitante

Ampliación documentada en [`PROPUESTA-GASTRONOMIA.md`](PROPUESTA-GASTRONOMIA.md):
plato típico por municipio (`lib/gastronomia.ts`, con fuentes), fichas reales de
Gastronomía y Alojamiento del catálogo, señales de demanda para hoteles y
operadores (6º agente) y el directorio del sismo *Es natural ayudar a Caldas*
(`lib/comercios-sismo.ts`, 63 comercios en 14 municipios). Visible en `/demo` y en
las slides "La capa se amplía" y "De dónde sale el dato".
