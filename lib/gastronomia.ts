/* ============================================================================
 * GASTRONOMÍA POR MUNICIPIO — Caldas
 * ----------------------------------------------------------------------------
 * "El plato típico o lo que más se come" en cada uno de los 27 municipios.
 * Curado a partir de fuentes públicas documentadas (ver FUENTES_GASTRONOMIA);
 * no hay datos inventados. Donde una fuente no documenta un plato propio del
 * municipio, se usa la especialidad de su subregión, señalada como tal.
 *
 * Los `slug` coinciden con los del catálogo Caldas es Natural (taxonomía
 * `zonas`) y con MUNICIPIOS del demo, para poder cruzar plato + fichas reales.
 * ==========================================================================*/

export type PlatoMunicipio = {
  /** slug de municipio (igual al del catálogo y al del demo) */
  slug: string
  municipio: string
  subregion: string
  /** Nombre corto del plato o producto más representativo. */
  plato: string
  /** Una frase: qué es y por qué es de ahí. Solo hechos de las fuentes. */
  nota: string
  /** Otros bocados citados por las fuentes para ese municipio. */
  tambien?: string[]
}

/* Municipios ordenados por subregión (la misma agrupación de la plataforma). */
export const GASTRONOMIA: PlatoMunicipio[] = [
  /* ---------------- Centro Sur ---------------- */
  {
    slug: 'manizales', municipio: 'Manizales', subregion: 'Centro Sur',
    plato: 'Mondongo caldense',
    nota: 'Sopa espesa de callo de res con papa, yuca y verduras; el plato de olla más pedido en los días fríos de la ciudad.',
    tambien: ['Chorizo manizaleño', 'Arepa de chócolo', 'Obleas y acordeones'],
  },
  {
    slug: 'villamaria', municipio: 'Villamaría', subregion: 'Centro Sur',
    plato: 'Chorizo de Villamaría',
    nota: 'Chorizo de cerdo tan reconocido que se vende fuera del municipio; se come a la parrilla con arepa y limón.',
    tambien: ['Changua', 'Mazamorra con panela'],
  },
  {
    slug: 'chinchina', municipio: 'Chinchiná', subregion: 'Centro Sur',
    plato: 'Chuleta del Títere',
    nota: 'Chuleta de cerdo apanada, insignia de los asaderos de la vía; acompaña la cultura cafetera del municipio.',
    tambien: ['Carnes a la parrilla y chuzos', 'Café de origen'],
  },
  {
    slug: 'palestina', municipio: 'Palestina', subregion: 'Centro Sur',
    plato: 'Fritanga de cerdo',
    nota: 'Chorizo de cerdo, chicharrón crocante y fritanga; la carne de cerdo es la base de la mesa local.',
  },
  {
    slug: 'neira', municipio: 'Neira', subregion: 'Centro Sur',
    plato: 'Corchos de Neira',
    nota: 'Dulce poroso de panela y pata de res, batido y estirado hasta airearlo, que le da nombre a las Fiestas del Corcho; la morcilla neirana también es muy valorada.',
    tambien: ['Morcilla', 'Quesadillas', 'Dulce de la cereza del café'],
  },

  /* ---------------- Norte ---------------- */
  {
    slug: 'salamina', municipio: 'Salamina', subregion: 'Norte',
    plato: 'Macana y huevos al vapor',
    nota: 'La macana es una bebida caliente y espesa de leche con galleta de soda, mantequilla y canela; los huevos al vapor se cocinan al vapor de la máquina de café.',
    tambien: ['Asorrete', 'Chorizos del Zacatín'],
  },
  {
    slug: 'aguadas', municipio: 'Aguadas', subregion: 'Norte',
    plato: 'Pionono de Aguadas',
    nota: 'Bizcocho enrollado relleno de arequipe con breva y bocadillo; se hornea en casas de familia del centro y es Pueblo Patrimonio.',
    tambien: ['Torta negra', 'Arepa de chócolo'],
  },
  {
    slug: 'aranzazu', municipio: 'Aranzazu', subregion: 'Norte',
    plato: 'Ponqué blanco y vino de moras',
    nota: 'La parva de Aranzazu —ponqué blanco— y el vino de moras acompañan sus chorizos y la chicha.',
    tambien: ['Chorizos', 'Chicha'],
  },
  {
    slug: 'pacora', municipio: 'Pácora', subregion: 'Norte',
    plato: 'Gelatina blanca y bizcochuelos',
    nota: 'Gelatina blanca de pata y bizcochuelos asados en latas vacías de sardinas; también la torta de bolo y los subidos de panela.',
  },
  {
    slug: 'filadelfia', municipio: 'Filadelfia', subregion: 'Norte',
    plato: 'Bizcochuelos de almidón de yuca',
    nota: 'Bizcochuelos hechos con almidón de yuca en vez de harina de trigo, y las moriscas.',
  },
  {
    slug: 'la-merced', municipio: 'La Merced', subregion: 'Norte',
    plato: 'Pandequeso en horno de leña',
    nota: 'Pandequeso horneado en leña, ideal para el "casao" con cuca; y los chorizos ahumados de la Locha.',
  },
  {
    slug: 'marulanda', municipio: 'Marulanda', subregion: 'Norte',
    plato: 'Sudado de oveja',
    nota: 'Sudado y rellena de oveja y el sancocho de tierra fría, propios del páramo ovejero del municipio.',
    tambien: ['Palitos de queso de Montebonito'],
  },

  /* ---------------- Alto Occidente ---------------- */
  {
    slug: 'riosucio', municipio: 'Riosucio', subregion: 'Alto Occidente',
    plato: 'Cena de gallina en hojas de bijao',
    nota: 'Gallina servida en hojas de bijao, con chiquichoques, bollo subido y "nalgas de ángel"; cocina del resguardo y del Carnaval.',
    tambien: ['Chicha', 'Chiquichoques'],
  },
  {
    slug: 'supia', municipio: 'Supía', subregion: 'Alto Occidente',
    plato: 'Colaciones de Supía',
    nota: 'Dulces de azúcar y de panela, herencia confitera del municipio; con mazamorra con arequipe, panderitos y alfandoques.',
    tambien: ['Guarapo', 'Mazamorra con arequipe'],
  },
  {
    slug: 'marmato', municipio: 'Marmato', subregion: 'Alto Occidente',
    plato: 'Sancocho de cancana',
    nota: 'Variante local del sancocho del pueblo minero; se acompaña con morcilla y el sirope, dulce concentrado de panela.',
    tambien: ['Morcilla', 'Sirope'],
  },

  /* ---------------- Bajo Occidente ---------------- */
  {
    slug: 'anserma', municipio: 'Anserma', subregion: 'Bajo Occidente',
    plato: 'Empanadas de cambray',
    nota: 'Empanadas de relleno dulce o salado y la caspiruleta, bebida de huevo y aguardiente; cocina del occidente cerdero.',
  },
  {
    slug: 'belalcazar', municipio: 'Belalcázar', subregion: 'Bajo Occidente',
    plato: 'Pandebono montañero',
    nota: 'Versión local del pandebono y el bizcochuelo; se comen mirando el Cristo Rey desde el mirador.',
  },
  {
    slug: 'risaralda', municipio: 'Risaralda', subregion: 'Bajo Occidente',
    plato: 'Patacones de yuca con hogao',
    nota: 'Patacones de yuca crocantes con hogao, y la yuca calada en fondos paneleros como dulce.',
  },
  {
    slug: 'san-jose', municipio: 'San José', subregion: 'Bajo Occidente',
    plato: 'Cachama de río',
    nota: 'Cachama, pez de río muy apreciado, con parva, aguacate y mermelada de cacao.',
  },
  {
    slug: 'viterbo', municipio: 'Viterbo', subregion: 'Bajo Occidente',
    plato: 'Pescado frito fresco',
    nota: 'Pescado frito fresco y "gauchos"; de postre, conservas de grosella con panela.',
  },

  /* ---------------- Alto Oriente ---------------- */
  {
    slug: 'manzanares', municipio: 'Manzanares', subregion: 'Alto Oriente',
    plato: 'Aguardiente amarillo',
    nota: 'Aguardiente amarillo de caña gorobeta, hoy marca registrada del municipio; con gelatina de pata y el pan manzanareño.',
    tambien: ['Salsa de aguacate Hass', 'Pan manzanareño'],
  },
  {
    slug: 'pensilvania', municipio: 'Pensilvania', subregion: 'Alto Oriente',
    plato: 'Dulces de toronja y papaya verde',
    nota: 'Dulces de toronja y papaya verde en almíbar, parva de sal y dulce, y vinos de feijoa y limón de las monjas de la Visitación.',
  },
  {
    slug: 'marquetalia', municipio: 'Marquetalia', subregion: 'Alto Oriente',
    plato: 'Alfandoques',
    nota: 'Alfandoques —melcocha de panela— y plátanos y yucas cocidos con cáscara en los fondos paneleros.',
  },

  /* ---------------- Magdalena Caldense ---------------- */
  {
    slug: 'la-dorada', municipio: 'La Dorada', subregion: 'Magdalena Caldense',
    plato: 'Viudo de pescado de río',
    nota: 'Pescado del Magdalena —bocachico, bagre, nicuro— cocido con yuca y plátano; se celebra en el Festival de la Subienda.',
    tambien: ['Lechona', 'Masato de maíz', 'Tamal'],
  },
  {
    slug: 'victoria', municipio: 'Victoria', subregion: 'Magdalena Caldense',
    plato: 'Pescado y asados de río',
    nota: 'Pescado frito y asados; en tierra alta, caldo de papa con costilla, pan y chocolate en leche.',
  },
  {
    slug: 'norcasia', municipio: 'Norcasia', subregion: 'Magdalena Caldense',
    plato: 'Pescado frito',
    nota: 'Pescado frito del embalse y la Miel, con frutas de tierra caliente: mangos y aguacates.',
  },
  {
    slug: 'samana', municipio: 'Samaná', subregion: 'Magdalena Caldense',
    plato: 'Pescado frito con alfandoques',
    nota: 'Pescado frito de río y, de dulce, alfandoques y panela; municipio de montaña húmeda y selva.',
  },
]

/** Índice por slug para cruce rápido con el itinerario. */
export const GASTRONOMIA_POR_SLUG: Record<string, PlatoMunicipio> = Object.fromEntries(
  GASTRONOMIA.map((g) => [g.slug, g]),
)

/* ----------------------------------------------------------------------------
 * Imagen de REFERENCIA del plato (no del restaurante). Fotos de dominio libre /
 * CC de Wikimedia Commons (o Wikipedia), descargadas a `public/gastronomia/`.
 * Cada municipio apunta a la foto que mejor representa su plato; donde el plato
 * exacto no está fotografiado se usa la del mismo tipo de preparación. La UI la
 * rotula como "imagen de referencia".
 *
 * Archivos: mondongo · chorizo · chuleta (chuleta valluna) · asado (fritanga) ·
 * corcho (corcho de Neira, foto de Radio Nacional/RTVC) · gelatina (gelatina de
 * pata en vaso) · pionono (brazo de reina) · parva (repostería) · pandebono ·
 * sancocho · empanada · patacon · pescado-frito (mojarra/seco de pescado) ·
 * pescado (sudado/viudo) · melcocha (alfandoque) · dulce-almibar (fruta en
 * almíbar) · aguardiente · bocadillo. Todos de Wikimedia Commons salvo `corcho`
 * (no hay imagen libre del corcho neirano; se usa la de Radio Nacional citada).
 * -------------------------------------------------------------------------- */
export const FOTO_POR_SLUG: Record<string, string> = {
  // Centro Sur
  manizales: '/gastronomia/mondongo.jpg', // Mondongo caldense
  villamaria: '/gastronomia/chorizo.jpg', // Chorizo de Villamaría
  chinchina: '/gastronomia/chuleta.jpg', // Chuleta del Títere (chuleta valluna)
  palestina: '/gastronomia/asado.jpg', // Fritanga de cerdo
  neira: '/gastronomia/corcho.jpg', // Corchos de Neira (panela y pata de res, aireados)
  // Norte
  salamina: '/gastronomia/gelatina.jpg', // Macana (bebida láctea espesa en vaso)
  aguadas: '/gastronomia/pionono.jpg', // Pionono de Aguadas
  aranzazu: '/gastronomia/parva.jpg', // Ponqué blanco / parva
  pacora: '/gastronomia/gelatina.jpg', // Gelatina blanca
  filadelfia: '/gastronomia/parva.jpg', // Bizcochuelos de almidón de yuca
  'la-merced': '/gastronomia/pandebono.jpg', // Pandequeso en horno de leña
  marulanda: '/gastronomia/sancocho.jpg', // Sudado de oveja
  // Alto Occidente
  riosucio: '/gastronomia/sancocho.jpg', // Cena de gallina en hojas de bijao
  supia: '/gastronomia/bocadillo.jpg', // Colaciones (dulce de Supía)
  marmato: '/gastronomia/sancocho.jpg', // Sancocho de cancana
  // Bajo Occidente
  anserma: '/gastronomia/empanada.jpg', // Empanadas de cambray
  belalcazar: '/gastronomia/pandebono.jpg', // Pandebono montañero
  risaralda: '/gastronomia/patacon.jpg', // Patacones de yuca con hogao
  'san-jose': '/gastronomia/pescado-frito.jpg', // Cachama de río
  viterbo: '/gastronomia/pescado-frito.jpg', // Pescado frito fresco
  // Alto Oriente
  manzanares: '/gastronomia/aguardiente.jpg', // Aguardiente amarillo
  pensilvania: '/gastronomia/dulce-almibar.jpg', // Dulces de toronja y papaya verde en almíbar
  marquetalia: '/gastronomia/melcocha.jpg', // Alfandoques (melcocha de panela)
  // Magdalena Caldense
  'la-dorada': '/gastronomia/pescado.jpg', // Viudo de pescado de río
  victoria: '/gastronomia/pescado-frito.jpg', // Pescado y asados de río
  norcasia: '/gastronomia/pescado-frito.jpg', // Pescado frito
  samana: '/gastronomia/pescado-frito.jpg', // Pescado frito con alfandoques
}

/** Fuentes públicas consultadas (2026-08). Ninguna cifra ni plato es inventado. */
export const FUENTES_GASTRONOMIA = [
  { label: 'Nautilus — Gastronomía del Viejo Caldas por subregión', url: 'https://nautilusrestaurante.co/gastronomia-de-la-region-antioquia-y-viejo-caldas/' },
  { label: 'Quehacer Cultural — Qué se come en Caldas', url: 'https://quehacer.co/que-se-come-en-caldas/' },
  { label: 'Lifeder — Platos típicos de Caldas', url: 'https://www.lifeder.com/platos-tipicos-de-caldas/' },
  { label: 'BC Noticias — Cocina tradicional de Caldas', url: 'https://www.bcnoticias.com.co/cocina-tradicional-y-generalidades-de-la-gastronomia-de-caldas/' },
  { label: 'Radio Nacional — Cinco platos de Salamina', url: 'https://radionacional.co/cultura/cinco-platos-que-debe-probar-si-va-salamina-caldas' },
  { label: 'Radio Nacional (RTVC) — Dulce de corcho de Neira (foto de referencia del corcho)', url: 'https://www.radionacional.co/dulces-de-colombia/historias/dulce-de-corcho-un-manjar-caldense-tipo-exportacion' },
  { label: 'Semana — El pescado de La Dorada', url: 'https://www.semana.com/turismo/articulo/el-pueblo-de-caldas-donde-se-come-un-delicioso-sancocho-de-pescado-es-un-lugar-ideal-para-los-amantes-de-la-naturaleza/202606/' },
  { label: 'Caldas es Natural — fichas de destinos', url: 'https://esnatural.caldas.gov.co/destinos/' },
  { label: 'Imágenes de referencia de los platos — Wikimedia Commons (dominio público / CC)', url: 'https://commons.wikimedia.org/' },
]
