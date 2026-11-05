import { redirect } from 'next/navigation'

// El demo vive en la raíz; esta ruta se conserva para los enlaces ya compartidos.
export default function Page() {
  redirect('/')
}
