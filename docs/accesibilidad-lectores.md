# Accesibilidad técnica: qué está verificado y cómo probar con lectores de pantalla

> **Estado: el recorrido con lectores de pantalla reales NO se ha hecho todavía.**
> Lo que sí está verificado es el DOM y el comportamiento con teclado (axe-core + Playwright).
> Un lector de pantalla puede encontrar problemas que ninguna prueba automática ve; por eso
> el criterio de aceptación «recorrido con NVDA, VoiceOver iOS y TalkBack, sin bloqueos» sigue
> abierto hasta que alguien complete las tablas de abajo.

## 1. Lo que ya está verificado (automático)

`npm run test:a11y` (en CI: `.github/workflows/a11y.yml`). Detalle en [`e2e/a11y.spec.ts`](../e2e/a11y.spec.ts).

| Qué | Cómo |
| --- | --- |
| Sin violaciones serias/críticas WCAG 2.0/2.1/2.2 A y AA (axe-core) | Portada, los 6 pasos de preguntas, municipios, resultado (ES y EN), «Plan para llevar» abierto, `/privacidad`, `/prestador` |
| Estructura: un `<header>` (banner), un `<main>` y un `<footer>`; un `h1` en cada pantalla (en los pasos va oculto y dice «Ruta Confiable») | Sin violaciones de ningún nivel (incluidas `landmark-one-main`, `page-has-heading-one`, `region`) en portada, paso 2, municipios y resultado |
| `<html lang>` cambia a `en` al elegir EN y vuelve a `es` | Prueba de idioma |
| Botones ES/EN con nombre («Español», «English»), `lang` propio y ≥ 44 × 44 px | Prueba de idioma |
| «Plan para llevar»: `<dialog>` modal, fondo inerte, Tab/Shift+Tab no salen, Esc cierra, el foco vuelve al botón | Prueba de diálogo |
| Aviso «Plan listo: N días, M municipios» en región `aria-live`; el texto rotativo de la carga no está en el árbol de accesibilidad | Prueba de anuncios |
| Correo: `autocomplete="email"`, `aria-invalid`, error con `role="alert"` asociado por `aria-describedby`; nombre con `autocomplete="name"` | Prueba de formulario |
| Flujo completo solo con teclado (foco + Enter, flechas en las tarjetas); todo elemento enfocado muestra indicador | Prueba de teclado |

Las violaciones moderadas y menores no rompen la integración continua, pero se imprimen en el log
(`[axe] …`) para revisarlas.

### Límites de lo automático
- axe no juzga si un texto alternativo, un orden de foco o un anuncio **tiene sentido** para quien escucha.
- No se probó la **impresión** del «Plan para llevar» después de pasarlo a `<dialog>` (el CSS de
  impresión se ajustó, pero hay que imprimir o guardar en PDF una vez y mirar el resultado).
- Información que antes estaba solo en `title=` (marcas «estimado», rótulos Dificultad/Duración,
  fuente de altitud, descripción del botón «Viaje en modo silver») ahora también se lee como texto
  oculto, pero **para quien ve la pantalla en táctil sigue sin haber forma de verla**: eso es del
  trabajo de tipografía/tarjetas (mostrarla en pantalla o en un popover tocable).

## 2. Cómo hacer el recorrido

### Preparación
- Sitio: <https://propuesta-caldas-rho.vercel.app> (o el servidor de desarrollo local).
- Una persona que ya use ese lector a diario es mejor evaluadora que alguien aprendiéndolo.
  Anotar su nivel (principiante / intermedio / experto).
- Grabar pantalla y audio si se puede, para revisar después.

### Combinaciones mínimas

| # | Lector | Navegador / sistema | Notas |
| --- | --- | --- | --- |
| 1 | NVDA (última versión) | Firefox en Windows | Modo exploración y modo foco |
| 2 | NVDA | Chrome en Windows | |
| 3 | VoiceOver | Safari en iOS | Gestos: deslizar, doble toque, rotor |
| 4 | TalkBack | Chrome en Android | Explorar al tacto y deslizar |

(Opcional: VoiceOver en macOS + Safari.)

### Guion — la misma ruta en cada combinación
Marcar en cada paso: **OK**, **Problema** (describir) o **Bloqueo** (no se pudo continuar).

| Paso | Qué hacer | Qué debería oírse / pasar |
| --- | --- | --- |
| 1. Portada | Entrar al sitio y recorrer de arriba abajo | Título de página; encabezado «Viaja por Caldas con confianza»; botones «Texto grande», «Español», «English» con nombre; «Armar mi viaje» |
| 2. Idioma | Activar «English» y volver a «Español» | La voz cambia de idioma; el botón activo se anuncia como «pulsado» |
| 3. Intereses | Recorrer la lista de casillas | Un grupo con la pregunta como nombre; cada casilla dice «marcado» o «no marcado»; el contador «Marcaste N opciones» se anuncia; se anuncia «Pregunta 1 de 7: Intereses» |
| 4. Duración, viaje tranquilo (5 partes), dormir, comida, transporte | Elegir una opción y tocar «Siguiente» | Se anuncia la pregunta nueva; el foco queda al inicio; las opciones se leen como botones de opción con su grupo; «Siguiente» dice «Elige una respuesta» mientras falte |
| 5. Pueblos | Elegir uno o más (o «Sorpréndeme») y «Armar mi plan» | Cada pueblo con su estado; el contador se anuncia; el aviso de «quedan lejos» se anuncia |
| 6. Espera | Esperar el plan | Se anuncia **una sola vez** «Estamos armando tu plan»; el consejo es fijo |
| 7. Plan listo | — | Se anuncia «Plan listo: N días, M municipios»; el foco cae en «Ver mi plan» |
| 8. Resultado | Recorrer los días con encabezados, regiones y chips | Cada día es una región con su nombre; los chips de navegación llevan al día; las marcas («estimado», sellos) se leen completas |
| 9. «Imprimir» | Abrir el plan para llevar | Se anuncia el diálogo «Tu plan para llevar»; el foco cae en «Cerrar»; no se puede llegar a la página de atrás; Esc cierra y el foco vuelve al botón |
| 10. Correo | Escribir un correo inválido y salir del campo | Se anuncia el error de inmediato (alerta); al volver al campo se lee «no válido» y el mensaje |
| 11. Compartir | «Copiar enlace» | Se anuncia «Enlace copiado» (sin tener que mirar el botón) |
| 12. Ayuda | Abrir «Necesito ayuda de una persona» (solo si hay canal configurado) | Diálogo con horario y enlaces |

### Orden de foco y regiones (hallazgo 9)
Con cada lector, además del guion:
1. Recorrer el resultado **solo con Tab** y anotar si el orden es lógico: encabezado → resumen →
   navegación por día → columnas de día → acciones → aprobar/enviar.
2. Abrir la lista de regiones/landmarks (NVDA: `D`; VoiceOver: rotor «Puntos de referencia»; TalkBack:
   controles de lectura «Encabezados») y anotar si los nombres sirven para saltar.
3. En pantallas estrechas, probar la fila horizontal de días: ¿se puede pasar de un día a otro sin
   perder el contexto?

## 3. Registro de hallazgos

Rellenar una fila por hallazgo. Severidad: **Bloqueo** (no se puede completar), **Alta** (se completa con
mucho esfuerzo o se pierde información importante), **Media**, **Baja**.

| Fecha | Persona / nivel | Lector + navegador | Paso | Qué pasó | Severidad | Ticket |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | _Sin pruebas todavía_ | — | — |

## 4. Resumen por combinación

| Combinación | Fecha | Quién | ¿Flujo completo sin bloqueos? | Hallazgos |
| --- | --- | --- | --- | --- |
| NVDA + Firefox | — | — | Pendiente | — |
| NVDA + Chrome | — | — | Pendiente | — |
| VoiceOver iOS + Safari | — | — | Pendiente | — |
| TalkBack + Chrome | — | — | Pendiente | — |
