import CargaDatos from '../../components/dashboard/CargaDatos.jsx'
import DatosDeContacto from '../../components/solicitudes/DatosDeContacto.jsx'
import SolicitudCard from '../../components/solicitudes/SolicitudCard.jsx'
import Button from '../../components/ui/Button.jsx'
import Alert from '../../components/ui/Alert.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { MENSAJES } from '../../constants/mensajes.js'
import { getHorarioLabel, ESTADOS_SOLICITUD } from '../../constants/solicitudes.js'
import { useAccionesTecnico } from '../../hooks/useAccionesTecnico.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useRecargarAlVencer } from '../../hooks/useRecargarAlVencer.js'
import { useAvisoDeNavegacion } from '../../hooks/useAvisoDeNavegacion.js'
import { getMisTrabajos, getSolicitudesParaRevisar } from '../../services/solicitudesService.js'
import { formatFechaCorta, formatFechaHora } from '../../utils/fechas.js'

const ESTADOS_ACTIVOS = [ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO]

// Iniciar cuando está aceptado y Completar cuando está en curso (bloques 17 y 18).
const SIGUIENTE_PASO = {
  [ESTADOS_SOLICITUD.ACEPTADA]: {
    accion: 'iniciar',
    label: 'Marcar en curso',
    texto: 'Coordiná la visita con el cliente. Cuando empieces el trabajo, marcalo en curso.',
  },
  [ESTADOS_SOLICITUD.EN_CURSO]: {
    accion: 'completar',
    label: 'Marcar completado',
    texto: 'Cuando termines, marcalo como completado para volver a recibir solicitudes.',
  },
}

function fechaTrabajo(t) {
  // `startedAt` todavía no está en el contrato: cuando backend lo mande, se muestra "En curso desde el …".
  if (t.status === ESTADOS_SOLICITUD.EN_CURSO && t.startedAt)
    return `En curso desde el ${formatFechaCorta(t.startedAt)}`
  if (t.completedAt) return `Completado el ${formatFechaCorta(t.completedAt)}`
  if (t.cancelledAt) return `Cancelado el ${formatFechaCorta(t.cancelledAt)}`
  return `Aceptado el ${formatFechaCorta(t.acceptedAt)}`
}

// /solicitudes del técnico: las solicitudes para revisar (con Aceptar y Rechazar), el trabajo activo (con
// Iniciar o Completar) y el historial. PROVISORIO: no hay Figma de esta pantalla; sigue el estilo de T1.
export default function SolicitudesTecnico() {
  const paraRevisar = useAsync(getSolicitudesParaRevisar)
  const trabajos = useAsync(getMisTrabajos)
  // Aviso que deja el detalle (por ejemplo, después de rechazar una solicitud).
  const avisoInicial = useAvisoDeNavegacion()
  const acciones = useAccionesTecnico(() => {
    paraRevisar.recargar()
    trabajos.recargar()
  })
  // Cuando vence una oferta con la pantalla abierta, deja de mostrarse (ya no se puede aceptar).
  useRecargarAlVencer(
    (paraRevisar.data ?? []).map((s) => s.offer?.expiresAt),
    paraRevisar.recargar,
  )

  const activo = trabajos.data?.find((t) => ESTADOS_ACTIVOS.includes(t.status))
  const historial = (trabajos.data ?? []).filter((t) => !ESTADOS_ACTIVOS.includes(t.status))

  return (
    <div className="mx-auto flex max-w-260 flex-col gap-8 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <div className="flex flex-col gap-2">
        <h1 className="text-h4 text-ink lg:text-h3">Solicitudes</h1>
        <p className="text-body text-ink-muted">
          Tenés 24 horas para responder cada solicitud. Podés tener un trabajo activo a la vez.
        </p>
      </div>

      {acciones.aviso ?? (avisoInicial && <Alert variant="success">{avisoInicial}</Alert>)}

      <Bloque titulo="Trabajo activo">
        <CargaDatos loading={trabajos.loading} error={trabajos.error}>
          {activo ? (
            <div className="lg:max-w-[calc(50%-0.5rem)]">
              <SolicitudCard
                solicitud={activo}
                estado={SIGUIENTE_PASO[activo.status].texto}
                fecha={fechaTrabajo(activo)}
                to={`/solicitudes/${activo.id}`}
              >
                <DatosDeContacto solicitudId={activo.id} />
                <Button
                  type="button"
                  onClick={() => acciones.pedir(SIGUIENTE_PASO[activo.status].accion, activo)}
                  className="w-full sm:w-auto"
                >
                  {SIGUIENTE_PASO[activo.status].label}
                </Button>
              </SolicitudCard>
            </div>
          ) : (
            <EmptyState
              title="No tenés un trabajo activo"
              description="Cuando aceptes una solicitud, la vas a ver acá con la dirección y el teléfono del cliente."
            />
          )}
        </CargaDatos>
      </Bloque>

      <Bloque titulo="Para revisar">
        <CargaDatos loading={paraRevisar.loading} error={paraRevisar.error}>
          {paraRevisar.data?.length > 0 ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {paraRevisar.data.map((s) => (
                <li key={s.id}>
                  <SolicitudCard
                    solicitud={s}
                    estado={`Respondé antes del ${formatFechaHora(s.offer.expiresAt)} · Horario: ${getHorarioLabel(s.preferredTime).toLowerCase()}`}
                    fecha={`Recibida el ${formatFechaCorta(s.offer.createdAt)}`}
                    to={`/solicitudes/${s.id}`}
                  >
                    <Button type="button" onClick={() => acciones.pedir('aceptar', s)} className="flex-1 sm:flex-none">
                      Aceptar
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => acciones.pedir('rechazar', s)}
                      className="flex-1 sm:flex-none"
                    >
                      Rechazar
                    </Button>
                  </SolicitudCard>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No tenés solicitudes para responder"
              description={
                activo ? MENSAJES.sinSolicitudesConTrabajoActivo : 'Cuando un cliente te elija, la vas a ver acá.'
              }
            />
          )}
        </CargaDatos>
      </Bloque>

      {historial.length > 0 && (
        <Bloque titulo="Historial">
          <ul className="grid gap-4 lg:grid-cols-2">
            {historial.map((t) => (
              <li key={t.id}>
                <SolicitudCard solicitud={t} fecha={fechaTrabajo(t)} />
              </li>
            ))}
          </ul>
        </Bloque>
      )}

      {acciones.dialogo}
    </div>
  )
}

function Bloque({ titulo, children }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-h5 text-ink lg:text-h4">{titulo}</h2>
      {children}
    </section>
  )
}
