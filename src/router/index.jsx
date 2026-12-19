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
import TituloDeRuta from './TituloDeRuta.jsx'
import { ROLES } from './roles.js'

export const router = createBrowserRouter([
  {
    element: <TituloDeRuta />,
    children: [
      { path: '/', element: <RootRedirect /> },
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <Login />, handle: { titulo: 'Iniciar sesión' } },
          { path: '/registro', element: <Registro />, handle: { titulo: 'Crear cuenta' } },
        ],
      },
      // Requiere sesión, pero solo para técnicos sin aprobar: la propia página redirige al resto.
      // Tiene su propia barra superior (Figma T0), por eso no va dentro de AuthLayout.
      { path: '/cuenta-en-revision', element: <CuentaEnRevision />, handle: { titulo: 'Cuenta en revisión' } },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/panel', element: <Dashboard />, handle: { titulo: 'Inicio' } },
              { path: '/perfil', element: <Perfil />, handle: { titulo: 'Mi perfil' } },
              {
                element: <ProtectedRoute roles={[ROLES.CLIENTE, ROLES.TECNICO]} />,
                children: [
                  { path: '/solicitudes', element: <Solicitudes />, handle: { titulo: 'Solicitudes' } },
                  {
                    path: '/solicitudes/:id',
                    element: <SolicitudDetalle />,
                    handle: { titulo: 'Detalle de la solicitud' },
                  },
                ],
              },
              {
                element: <ProtectedRoute roles={[ROLES.CLIENTE]} />,
                children: [
                  {
                    path: '/solicitudes/nueva',
                    element: <NuevaSolicitud />,
                    handle: { barrasPropias: true, titulo: 'Nueva solicitud' },
                  },
                  {
                    path: '/solicitudes/:id/elegir-tecnico',
                    element: <ElegirTecnico />,
                    handle: { titulo: 'Elegir técnico' },
                  },
                ],
              },
              {
                element: <ProtectedRoute roles={[ROLES.ADMIN]} />,
                children: [
                  // /admin era la página con pestañas: lleva a Usuarios (o a Solicitudes, si venía con ?pestana=solicitudes).
                  { path: '/admin', element: <RedirigirAdmin /> },
                  {
                    path: '/admin/usuarios',
                    element: <Admin seccion="usuarios" />,
                    handle: { titulo: 'Gestión de usuarios' },
                  },
                  {
                    path: '/admin/solicitudes',
                    element: <Admin seccion="solicitudes" />,
                    handle: { titulo: 'Solicitudes' },
                  },
                  { path: '/admin/tecnicos', element: <AdminTecnicos />, handle: { titulo: 'Aprobación de técnicos' } },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound />, handle: { titulo: 'Página no encontrada' } },
    ],
  },
])
