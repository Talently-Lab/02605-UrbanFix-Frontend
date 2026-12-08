import { CalendarDays, MapPin } from 'lucide-react'
import { ESPECIALIDADES, getEspecialidadLabel } from '../../constants/especialidades.js'
import { formatFechaCorta } from '../../utils/fechas.js'
import EstadoBadge from '../EstadoBadge.jsx'

// Tarjeta de una solicitud en los listados: servicio (con su ícono) como título, badge de estado,
// descripción, barrio y fecha. `estado` es la línea que explica en qué está la solicitud y `children`,
// las acciones (cada listado pone las suyas). `fecha` reemplaza a "Creada el …" en los listados que no traen
// createdAt (las ofertas y los trabajos del técnico).
// La dirección exacta no llega en los listados (D-018): se muestra el barrio, que es la ubicación pública.
export default function SolicitudCard({ solicitud, estado, destacarEstado = false, fecha, children }) {
  const { category, description, neighborhoodName, status, createdAt } = solicitud
  const textoFecha = fecha ?? (createdAt && `Creada el ${formatFechaCorta(createdAt)}`)
  const icono = ESPECIALIDADES.find((e) => e.value === category)?.icono

  return (
    <article className="flex h-full flex-col gap-4 rounded-xl border border-surface-200 bg-surface-100 p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {icono && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle">
              <img src={icono} alt="" className="h-5 w-5" />
            </span>
          )}
          <h3 className="text-h5 text-ink">{getEspecialidadLabel(category)}</h3>
        </div>
        <EstadoBadge estado={status} />
      </header>

      <p className="line-clamp-3 text-body break-words text-ink">{description}</p>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-ink-muted">
        <li className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Barrio:</span>
          {neighborhoodName}, CABA
        </li>
        {textoFecha && (
          <li className="flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            {textoFecha}
          </li>
        )}
      </ul>

      {estado && (
        <p
          className={`rounded-sm px-3 py-2 text-body-sm ${destacarEstado ? 'bg-warning-subtle text-ink' : 'bg-surface-50 text-ink-muted'}`}
        >
          {estado}
        </p>
      )}

      {children && <div className="mt-auto flex flex-wrap gap-2 border-t border-surface-200 pt-4">{children}</div>}
    </article>
  )
}
