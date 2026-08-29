import type { Metadata } from 'next'
import DemoExperience from '@/components/demo/DemoExperience'

export const metadata: Metadata = {
  title: 'Demo · Perfil de viajero en 9 preguntas — Caldas es Natural',
  description: 'Prototipo interactivo del onboarding: arma tu viaje en 9 preguntas rápidas, sin registro.',
}

export default function Page() {
  return <DemoExperience />
}
