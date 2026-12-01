import { WifiOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { MENSAJES } from '../constants/mensajes.js'
import Button from './ui/Button.jsx'
import Spinner from './ui/Spinner.jsx'

// Pantalla mientras se recupera la sesión guardada, o si no se pudo por un problema de conexión.
// En ese caso no se cierra la sesión: la persona puede reintentar o salir.
export default function EstadoSesion() {
  const { sessionError, reintentarSesion, logout } = useAuth()

  if (!sessionError) {
    return (
      <div className="flex min-h-screen items-center justify-center text-ink-muted">
        <Spinner className="h-8 w-8" label="Cargando sesión" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-100 px-4">
      <div role="alert" className="flex max-w-100 flex-col items-center gap-4 text-center">
        <WifiOff className="h-10 w-10 text-ink-muted" aria-hidden="true" />
        <h1 className="text-h4 text-ink">{MENSAJES.sinConexionTitulo}</h1>
        <p className="text-body text-ink-muted">{MENSAJES.sinConexion}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={reintentarSesion}>Reintentar</Button>
          <Button variant="secondary" onClick={logout}>
            Cerrar sesión
          </Button>
        </div>
      </div>
    </div>
  )
}
