import { createBrowserRouter } from 'react-router'
import AppLayout from '../layouts/AppLayout.jsx'
import AuthLayout from '../layouts/AuthLayout.jsx'
import Admin from '../pages/Admin.jsx'
import AdminTecnicos from '../pages/admin/AdminTecnicos.jsx'
import CuentaEnRevision from '../pages/CuentaEnRevision.jsx'
import Dashboard from '../pages/Dashboard.jsx'
import Login from '../pages/Login.jsx'
import NotFound from '../pages/NotFound.jsx'
import Perfil from '../pages/Perfil.jsx'
import Registro from '../pages/Registro.jsx'
import ElegirTecnico from '../pages/solicitudes/ElegirTecnico.jsx'
import NuevaSolicitud from '../pages/solicitudes/NuevaSolicitud.jsx'
import SolicitudDetalle from '../pages/solicitudes/SolicitudDetalle.jsx'
import Solicitudes from '../pages/solicitudes/Solicitudes.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'
import RedirigirAdmin from './RedirigirAdmin.jsx'
import RootRedirect from './RootRedirect.jsx'
import { ROLES } from './roles.js'

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/registro', element: <Registro /> },
    ],
  },
  // Requiere sesión, pero solo para técnicos sin aprobar: la propia página redirige al resto.
  // Tiene su propia barra superior (Figma T0), por eso no va dentro de AuthLayout.
  { path: '/cuenta-en-revision', element: <CuentaEnRevision /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/panel', element: <Dashboard /> },
          { path: '/perfil', element: <Perfil /> },
          {
            element: <ProtectedRoute roles={[ROLES.CLIENTE, ROLES.TECNICO]} />,
            children: [
              { path: '/solicitudes', element: <Solicitudes /> },
              { path: '/solicitudes/:id', element: <SolicitudDetalle /> },
            ],
          },
          {
            element: <ProtectedRoute roles={[ROLES.CLIENTE]} />,
            children: [
              { path: '/solicitudes/nueva', element: <NuevaSolicitud />, handle: { barrasPropias: true } },
              { path: '/solicitudes/:id/elegir-tecnico', element: <ElegirTecnico /> },
            ],
          },
          {
            element: <ProtectedRoute roles={[ROLES.ADMIN]} />,
            children: [
              // /admin era la página con pestañas: lleva a Usuarios (o a Solicitudes, si venía con ?pestana=solicitudes).
              { path: '/admin', element: <RedirigirAdmin /> },
              { path: '/admin/usuarios', element: <Admin seccion="usuarios" /> },
              { path: '/admin/solicitudes', element: <Admin seccion="solicitudes" /> },
              { path: '/admin/tecnicos', element: <AdminTecnicos /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])
