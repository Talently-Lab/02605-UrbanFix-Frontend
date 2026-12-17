import { Clock, MapPin } from 'lucide-react'
import { Link } from 'react-router'
import { ESPECIALIDADES, getEspecialidadLabel } from '../../constants/especialidades.js'
import { horasRestantes } from '../../utils/fechas.js'

// Con pocas horas, el plazo se marca en naranja (Figma: "quedan 3 h").
const HORAS_URGENTE = 6

// Tarjeta compacta de una solicitud para revisar (Figma: Solicitudes del técnico, "Para revisar"). Toda la tarjeta
// abre el detalle: en escritorio al costado, en celular en su página. Aceptar y Rechazar están en el detalle.
export default function OfertaCard({ solicitud, to, seleccionada = false }) {
  const { category, description, neighborhoodName, offer } = solicitud
  const icono = ESPECIALIDADES.find((e) => e.value === category)?.icono
  const horas = horasRestantes(offer.expiresAt)

  return (
    <article
      className={`relative flex gap-3 rounded-xl border p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-primary ${
        seleccionada ? 'border-primary bg-primary-subtle' : 'border-surface-200 bg-surface-100 hover:border-border'
      }`}
    >
      {icono && (
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${seleccionada ? 'bg-surface-100' : 'bg-primary-subtle'}`}
        >
          <img src={icono} alt="" className="h-6 w-6" />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-body font-semibold text-ink">
          <Link
            to={to}
            aria-current={seleccionada ? 'true' : undefined}
            className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
          >
            {getEspecialidadLabel(category)}
          </Link>
        </h3>
        <p className="line-clamp-2 text-body-sm break-words text-ink">{description}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-ink-muted">
          <span className="flex items-center gap-1">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">Barrio:</span>
            {neighborhoodName}
          </span>
          <span className={`flex items-center gap-1 ${horas <= HORAS_URGENTE ? 'font-semibold text-accent' : ''}`}>
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            quedan {horas} h<span className="sr-only"> para responder</span>
          </span>
        </p>
      </div>
    </article>
  )
}
