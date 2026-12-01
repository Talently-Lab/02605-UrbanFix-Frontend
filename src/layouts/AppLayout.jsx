import { Outlet, useMatches, useNavigate } from 'react-router'
import BottomNav from '../components/BottomNav.jsx'
import Logo from '../components/Logo.jsx'
import Sidebar from '../components/Sidebar.jsx'
import UserMenu from '../components/UserMenu.jsx'
import { useAuth } from '../context/AuthContext.jsx'

// App autenticada (Figma C1/T1). Escritorio: Sidebar a la izquierda y chip del usuario arriba a la derecha.
// Celular: barra superior con el isotipo y el avatar, y la navegación fija abajo.
// Las rutas con `handle: { barrasPropias: true }` (por ejemplo, "Crear solicitud") tienen en celular su propio
// encabezado y su barra de botones, así que ahí se ocultan las del layout.
export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const barrasPropias = useMatches().some((match) => match.handle?.barrasPropias)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-surface-100 lg:flex">
      <Sidebar role={user.role} onLogout={handleLogout} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`${barrasPropias ? 'hidden lg:flex' : 'flex'} h-14 items-center justify-between border-b border-surface-200 bg-surface-100 px-4 lg:h-22 lg:justify-end lg:border-b-0 lg:px-10`}
        >
          <Logo variant="isotipo" to="/panel" className="lg:hidden" imgClassName="h-8" />
          <UserMenu name={user.name} onLogout={handleLogout} />
        </header>

        {/* pb-16: espacio para que la barra inferior no tape el final del contenido en celular. */}
        <main className={`flex-1 lg:pt-0 lg:pb-0 ${barrasPropias ? '' : 'pt-6 pb-16'}`}>
          <Outlet />
        </main>
      </div>

      {!barrasPropias && <BottomNav role={user.role} />}
    </div>
  )
}
