import { Check, Phone } from 'lucide-react'
import { useCallback } from 'react'
import { ESPECIALIDADES, getEspecialidadLabel } from '../../constants/especialidades.js'
import { ESTADOS_SOLICITUD, getHorarioLabel } from '../../constants/solicitudes.js'
import { useAsync } from '../../hooks/useAsync.js'
import { getSolicitud } from '../../services/solicitudesService.js'
import { formatFechaHora, formatFechaHoraBreve, primerNombre } from '../../utils/fechas.js'
import { formatDireccionCompleta } from '../../utils/formato.js'
import EstadoBadge from '../EstadoBadge.jsx'
import Button from '../ui/Button.jsx'
import { buttonClassName } from '../ui/buttonStyles.js'

const HECHO = 'hecho'
const ACTUAL = 'actual'
const PROXIMO = 'proximo'

// Seguimiento horizontal del trabajo activo. "En curso" no tiene fecha hasta que backend mande `startedAt`.
function pasos({ status, createdAt, acceptedAt, startedAt }) {
  const enCurso = status === ESTADOS_SOLICITUD.EN_CURSO
  return [
    { titulo: 'Recibida', estado: HECHO, fecha: createdAt },
    { titulo: 'Aceptada', estado: HECHO, fecha: acceptedAt },
    enCurso
      ? { titulo: 'En curso', estado: HECHO, fecha: startedAt }
      : { titulo: 'En curso', estado: ACTUAL, nota: 'Cuando empieces' },
    { titulo: 'Completada', estado: enCurso ? ACTUAL : PROXIMO, nota: enCurso ? 'Cuando termines' : undefined },
  ]
}

const BARRA = { [HECHO]: 'bg-success', [ACTUAL]: 'border-2 border-accent', [PROXIMO]: 'bg-surface-200' }

// Figma: Solicitudes del técnico con trabajo activo. Ocupa todo el ancho y tiene lo necesario para ir y hacer el
// trabajo: cliente y teléfono, dirección con indicaciones, seguimiento y la acción que sigue. La dirección y el
// teléfono salen del detalle (bloque 12B, D-043): el listado de trabajos no los trae.
export default function TrabajoActivoCard({ trabajo, onAccion }) {
  const cargar = useCallback(() => getSolicitud(trabajo.id), [trabajo.id])
  const { data: detalle } = useAsync(cargar)
  // El estado sale del listado, que se actualiza después de cada acción; la dirección y el teléfono, del detalle.
  const datos = { ...detalle, ...trabajo }
  const { address, clientPhone, clientName, status } = datos
  const enCurso = status === ESTADOS_SOLICITUD.EN_CURSO
  const icono = ESPECIALIDADES.find((e) => e.value === datos.category)?.icono
  const desde =
    enCurso && datos.startedAt
      ? `En curso desde el ${formatFechaHora(datos.startedAt)}`
      : `Aceptado el ${formatFechaHora(datos.acceptedAt)}`

  return (
    <article className="flex flex-col gap-6 rounded-xl border-[1.5px] border-primary bg-surface-100 p-5 lg:p-8">
      <header className="flex items-start gap-4">
        {icono && (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary-subtle lg:h-14 lg:w-14">
            <img src={icono} alt="" className="h-7 w-7" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="text-h4 text-ink">{getEspecialidadLabel(datos.category)}</h3>
            <EstadoBadge estado={status} />
          </div>
          <p className="text-body break-words text-ink">{datos.description}</p>
          <p className="text-body-sm text-ink-muted">
            {desde} · Horario preferido: {getHorarioLabel(datos.preferredTime)}
          </p>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-2 rounded-lg bg-surface-50 p-5">
          <h4 className="text-body font-semibold text-ink">Cliente</h4>
          {clientName && <p className="text-body font-semibold text-ink">{clientName}</p>}
          {clientPhone ? (
            <a
              href={`tel:${clientPhone}`}
              className="-my-2.5 flex items-center gap-1.5 self-start py-2.5 text-body font-semibold text-primary hover:underline"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              {clientPhone}
            </a>
          ) : (
            <p className="text-body-sm text-ink-muted">{detalle ? 'Sin teléfono cargado.' : 'Cargando…'}</p>
          )}
        </section>
        <section className="flex flex-col gap-2 rounded-lg bg-surface-50 p-5">
          <h4 className="text-body font-semibold text-ink">Dónde</h4>
          {address ? (
            <p className="text-body font-semibold text-ink">{formatDireccionCompleta(address)}</p>
          ) : (
            !detalle && <p className="text-body-sm text-ink-muted">Cargando…</p>
          )}
          <p className="text-body-sm text-ink-muted">
            {[datos.neighborhoodName, address?.directions].filter(Boolean).join(' · ')}
          </p>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h4 className="text-body font-semibold text-ink">Seguimiento</h4>
        <ol className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          {pasos(datos).map(({ titulo, estado, fecha, nota }) => (
            <li key={titulo} className="flex flex-col gap-2">
              <span aria-hidden="true" className={`h-1.5 rounded-full ${BARRA[estado]}`} />
              <span
                className={`flex items-center gap-1.5 text-body-sm font-semibold ${estado === PROXIMO ? 'text-ink-muted' : 'text-ink'}`}
              >
                {estado === HECHO && <Check className="h-4 w-4 text-success" strokeWidth={3} aria-hidden="true" />}
                {estado === ACTUAL && <span className="h-3.5 w-3.5 rounded-full border-2 border-accent" />}
                <span className="sr-only">
                  {estado === HECHO ? 'Hecho: ' : estado === ACTUAL ? 'Paso actual: ' : ''}
                </span>
                {titulo}
              </span>
              {fecha && <span className="text-body-sm text-ink-muted">{formatFechaHoraBreve(fecha)}</span>}
              {nota && <span className="text-body-sm font-semibold text-accent">{nota}</span>}
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-col gap-3 border-t border-surface-200 pt-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          {enCurso ? (
            <Button type="button" variant="success" onClick={() => onAccion('completar', trabajo)}>
              <Check className="h-4.5 w-4.5" aria-hidden="true" />
              Marcar como completado
            </Button>
          ) : (
            <Button type="button" onClick={() => onAccion('iniciar', trabajo)}>
              Marcar en curso
            </Button>
          )}
          {clientPhone && (
            <a href={`tel:${clientPhone}`} className={buttonClassName('secondary', { link: true })}>
              <Phone className="h-4.5 w-4.5" aria-hidden="true" />
              {clientName ? `Llamar a ${primerNombre(clientName)}` : 'Llamar al cliente'}
            </a>
          )}
        </div>
        <p className="text-body-sm text-ink-muted">
          {enCurso
            ? 'Solo vos podés marcarlo como completado. Si no vas a poder terminarlo, contactá al equipo de UrbanFix: no podés cancelarlo desde la app.'
            : 'Coordiná la visita con el cliente. Cuando empieces el trabajo, marcalo en curso.'}
        </p>
      </div>
    </article>
  )
}
