import { CalendarDays, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { ESPECIALIDADES, getEspecialidadLabel } from '../../constants/especialidades.js'
import { formatFechaCorta } from '../../utils/fechas.js'
import EstadoBadge from '../EstadoBadge.jsx'

// Tarjeta de una solicitud en los listados: servicio (con su ícono) como título, badge de estado,
// descripción, barrio y fecha. `estado` es la línea que explica en qué está la solicitud y `children`,
// las acciones (cada listado pone las suyas). `fecha` reemplaza a "Creada el …" en los listados que no traen
// createdAt (las ofertas y los trabajos del técnico).
// Con `to`, toda la tarjeta lleva al detalle (Design QA, C4): el título es el link y lo estira sobre la tarjeta
// con `after:absolute`. Las acciones quedan por encima (`relative z-10`) para que se puedan tocar.
// La dirección exacta no llega en los listados (D-018): se muestra el barrio, sin ", CABA" (todo el MVP es CABA).
// `seleccionada`: es la que se ve en el panel de detalle de al lado (escritorio).
export default function SolicitudCard({
  solicitud,
  estado,
  destacarEstado = false,
  fecha,
  to,
  seleccionada = false,
  children,
}) {
  const { category, description, neighborhoodName, status, createdAt } = solicitud
  const textoFecha = fecha ?? (createdAt && `Creada el ${formatFechaCorta(createdAt)}`)
  const icono = ESPECIALIDADES.find((e) => e.value === category)?.icono
  const titulo = getEspecialidadLabel(category)

  return (
    <article
      className={`relative flex h-full flex-col gap-4 rounded-xl border p-5 ${
        seleccionada ? 'border-primary bg-primary-subtle/40' : 'border-surface-200 bg-surface-100'
      } ${
        to ? 'transition-colors hover:border-border has-focus-visible:outline-2 has-focus-visible:outline-primary' : ''
      }`}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {icono && (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary-subtle lg:h-12 lg:w-12">
              <img src={icono} alt="" className="h-7 w-7" />
            </span>
          )}
          <h3 className="text-h5 text-ink">
            {to ? (
              <Link
                to={to}
                aria-current={seleccionada ? 'true' : undefined}
                className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
              >
                {titulo}
              </Link>
            ) : (
              titulo
            )}
          </h3>
        </div>
        <EstadoBadge estado={status} />
      </header>

      <p className="line-clamp-3 text-body break-words text-ink">{description}</p>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-ink-muted">
        <li className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Barrio:</span>
          {neighborhoodName}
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
          className={`text-body-sm ${destacarEstado ? 'rounded-sm bg-warning-subtle px-3 py-2 text-ink' : 'text-ink-muted'}`}
        >
          {estado}
        </p>
      )}

      {children && (
        <div className="relative z-10 mt-auto flex flex-wrap gap-2 border-t border-surface-200 pt-4">{children}</div>
      )}
    </article>
  )
}
