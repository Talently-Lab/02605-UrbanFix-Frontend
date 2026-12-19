import { useEffect } from 'react'
import { Outlet, useMatches } from 'react-router'

// Título de la pestaña según la ruta (`handle.titulo` en el router). Ayuda a distinguir pestañas e historial, y los
// lectores de pantalla lo anuncian al cambiar de página.
export default function TituloDeRuta() {
  const titulo = useMatches().findLast((m) => m.handle?.titulo)?.handle.titulo
  useEffect(() => {
    document.title = titulo ? `${titulo} · UrbanFix` : 'UrbanFix'
  }, [titulo])
  return <Outlet />
}
