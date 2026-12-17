import { Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { ROLES } from '../router/roles.js'
import DashboardCliente from './dashboard/DashboardCliente.jsx'
import DashboardTecnico from './dashboard/DashboardTecnico.jsx'

// /panel es una sola ruta: cada rol ve su propio dashboard.
// ProtectedRoute ya garantiza que hay sesión y que el técnico está aprobado.
// El admin no tiene dashboard (Design QA, queda post-MVP): su inicio es Gestión de usuarios.
const DASHBOARDS = {
  [ROLES.CLIENTE]: DashboardCliente,
  [ROLES.TECNICO]: DashboardTecnico,
}

export default function Dashboard() {
  const { user } = useAuth()
  if (user.role === ROLES.ADMIN) return <Navigate to="/admin/usuarios" replace />
  const DashboardDelRol = DASHBOARDS[user.role]
  return <DashboardDelRol />
}
