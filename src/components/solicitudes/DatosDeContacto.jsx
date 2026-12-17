import { Clock, MapPin, Phone, User } from 'lucide-react'
import { useCallback } from 'react'
import { getHorarioLabel } from '../../constants/solicitudes.js'
import { useAsync } from '../../hooks/useAsync.js'
import { getSolicitud } from '../../services/solicitudesService.js'
import { formatDireccionCompleta } from '../../utils/formato.js'
import { buttonClassName } from '../ui/buttonStyles.js'

// Cómo llegar y a quién llamar en el trabajo activo (Design QA del técnico, punto 2). El listado de trabajos no trae
// la dirección ni el teléfono (contrato, bloque 16): se piden al detalle, que los entrega en ACCEPTED e IN_PROGRESS
// (D-043). `clientName` todavía no está en el contrato: se muestra cuando backend lo mande.
export default function DatosDeContacto({ solicitudId }) {
  const cargar = useCallback(() => getSolicitud(solicitudId), [solicitudId])
  const { data } = useAsync(cargar)
  // Si el detalle falla, la tarjeta sigue sirviendo: el detalle completo está a un toque.
  if (!data?.address) return null
  const { address, clientPhone, clientName, preferredTime } = data

  return (
    <div className="flex w-full flex-col gap-3 rounded-md bg-surface-50 p-4 text-body-sm text-ink">
      {clientName && (
        <p className="flex items-center gap-2 font-semibold">
          <User className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          {clientName}
        </p>
      )}
      <div className="flex gap-2">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <p className="font-semibold">{formatDireccionCompleta(address)}</p>
          {address.directions && <p className="text-ink-muted">{address.directions}</p>}
        </div>
      </div>
      <p className="flex items-center gap-2">
        <Clock className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
        Horario preferido: {getHorarioLabel(preferredTime).toLowerCase()}
      </p>
      {clientPhone && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-muted">Comunicate para coordinar la visita.</p>
          <a href={`tel:${clientPhone}`} className={`${buttonClassName('secondary', { link: true })} h-10`}>
            <Phone className="h-4 w-4" aria-hidden="true" />
            Llamar
            <span className="sr-only"> al {clientPhone}</span>
          </a>
        </div>
      )}
    </div>
  )
}
