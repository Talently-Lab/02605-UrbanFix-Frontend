import { ChevronLeft } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import DetalleSolicitud from '../../components/solicitudes/DetalleSolicitud.jsx'
import { MENSAJES } from '../../constants/mensajes.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { ROLES } from '../../router/roles.js'

// /solicitudes/:id: el detalle en su propia página. En celular se llega desde las tarjetas; en escritorio el detalle
// se ve al costado de la lista, pero esta página sigue funcionando para los links directos.
export default function SolicitudDetalle() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const esCliente = user.role === ROLES.CLIENTE

  return (
    <div className="mx-auto flex max-w-200 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <Link
        to="/solicitudes"
        className="flex h-11 items-center gap-1.5 self-start text-body font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
        {esCliente ? 'Volver a mis solicitudes' : 'Volver a solicitudes'}
      </Link>

      {/* Después de rechazar, el técnico ya no tiene acceso a la solicitud: vuelve a la lista. */}
      <DetalleSolicitud
        id={id}
        onRechazada={() => navigate('/solicitudes', { state: { aviso: MENSAJES.ofertaRechazada } })}
      />
    </div>
  )
}
