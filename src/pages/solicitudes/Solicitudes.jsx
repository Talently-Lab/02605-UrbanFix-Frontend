import { useAuth } from '../../context/AuthContext.jsx'
import { ROLES } from '../../router/roles.js'
import MisSolicitudes from './MisSolicitudes.jsx'
import SolicitudesTecnico from './SolicitudesTecnico.jsx'

// /solicitudes muestra una pantalla distinta según el rol: el cliente ve las suyas (Figma C4) y el técnico,
// las que tiene para revisar y sus trabajos.
export default function Solicitudes() {
  const { user } = useAuth()
  if (user.role === ROLES.CLIENTE) return <MisSolicitudes />
  return <SolicitudesTecnico />
}
