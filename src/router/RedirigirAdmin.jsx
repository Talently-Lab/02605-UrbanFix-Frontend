import { Navigate, useSearchParams } from 'react-router'

// /admin era la página con pestañas: lleva a Usuarios, o a Solicitudes si venía con ?pestana=solicitudes.
export default function RedirigirAdmin() {
  const [searchParams] = useSearchParams()
  const destino = searchParams.get('pestana') === 'solicitudes' ? '/admin/solicitudes' : '/admin/usuarios'
  return <Navigate to={destino} replace />
}
