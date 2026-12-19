import { useSyncExternalStore } from 'react'

// true desde `lg` (1024px), el mismo corte que usa Tailwind para el diseño de escritorio.
const consulta = '(min-width: 64rem)'

const suscribir = (avisar) => {
  const media = window.matchMedia(consulta)
  media.addEventListener('change', avisar)
  return () => media.removeEventListener('change', avisar)
}

export const useEsEscritorio = () => useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches)
