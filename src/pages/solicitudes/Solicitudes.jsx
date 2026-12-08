import Placeholder from '../../components/Placeholder.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { ROLES } from '../../router/roles.js'
import MisSolicitudes from './MisSolicitudes.jsx'

// /solicitudes muestra una pantalla distinta según el rol: el cliente ve las suyas (Figma C4).
export default function Solicitudes() {
  const { user } = useAuth()
  if (user.role === ROLES.CLIENTE) return <MisSolicitudes />
  return <Placeholder title="Solicitudes" />
}
