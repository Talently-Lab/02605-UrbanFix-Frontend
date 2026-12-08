import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

// Aviso que deja otra pantalla al navegar hasta acá (por ejemplo, "Tu solicitud quedó creada").
// Se borra del historial para que no vuelva a aparecer al recargar.
export function useAvisoDeNavegacion() {
  const location = useLocation()
  const navigate = useNavigate()
  const [aviso] = useState(location.state?.aviso ?? '')
  useEffect(() => {
    if (aviso) navigate(location.pathname, { replace: true, state: null })
  }, [aviso, location.pathname, navigate])
  return aviso
}
