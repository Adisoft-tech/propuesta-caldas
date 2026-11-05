import type { Metadata } from 'next'
import DemoExperience from '@/components/demo/DemoExperience'

export const metadata: Metadata = {
  title: 'Adisoft · Demo Caldas es Natural',
  description: 'Arma tu viaje por Caldas con unas preguntas rápidas, sin registro (con modo turismo silver y rutas temáticas): itinerario editable, sellos de confianza y avisos de seguridad.',
}

export default function Page() {
  return <DemoExperience />
}
