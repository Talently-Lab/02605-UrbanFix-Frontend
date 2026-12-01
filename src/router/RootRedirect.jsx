import { Navigate } from 'react-router'
import EstadoSesion from '../components/EstadoSesion.jsx'
import { useAuth } from '../context/AuthContext.jsx'

// No hay página de inicio pública (el diseño arranca en el login): "/" lleva al login o al panel según la sesión.
export default function RootRedirect() {
  const { user, loading, sessionError } = useAuth()

  if (loading || sessionError) return <EstadoSesion />
  return <Navigate to={user ? '/panel' : '/login'} replace />
}
