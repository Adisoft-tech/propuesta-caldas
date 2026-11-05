import type { SlideDef } from '@/lib/slides'

import Cover from './01-cover'
import Oportunidad from './02-oportunidad'
import Gastronomia from './03b-gastronomia'
import Reactivacion from './03c-reactivacion'
import Confianza from './03d-confianza'
import RecorridoVisitante from './05-recorrido-visitante'
import Funcionalidades from './07-funcionalidades'
import Fuentes from './07b-fuentes'
import LimiteHonesto from './11-limite-honesto'

export const slides: SlideDef[] = [
  { id: 'cover', label: 'Portada', Component: Cover },
  { id: 'oportunidad', label: 'La oportunidad', Component: Oportunidad },
  { id: 'recorrido-visitante', label: 'Recorrido del visitante', Component: RecorridoVisitante },
  { id: 'funcionalidades', label: 'Funcionalidades', Component: Funcionalidades },
  { id: 'gastronomia', label: 'Más allá del destino', Component: Gastronomia },
  { id: 'reactivacion', label: 'Índice de reactivación', Component: Reactivacion },
  { id: 'confianza', label: 'Sellos de confianza', Component: Confianza },
  { id: 'fuentes', label: 'De dónde sale el dato', Component: Fuentes },
  { id: 'limite', label: 'Límite honesto', Component: LimiteHonesto },
]
