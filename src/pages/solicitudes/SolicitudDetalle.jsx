import { ChevronLeft, Lock, MapPin, Phone } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import CargaDatos from '../../components/dashboard/CargaDatos.jsx'
import EstadoBadge from '../../components/EstadoBadge.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Button from '../../components/ui/Button.jsx'
import ButtonLink from '../../components/ui/ButtonLink.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import { ESPECIALIDADES, getEspecialidadLabel } from '../../constants/especialidades.js'
import { MENSAJES } from '../../constants/mensajes.js'
import { ESTADOS_SOLICITUD, getHorarioLabel } from '../../constants/solicitudes.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useAccionesTecnico } from '../../hooks/useAccionesTecnico.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useRecargarAlVencer } from '../../hooks/useRecargarAlVencer.js'
import { ROLES } from '../../router/roles.js'
import { cancelarSolicitud, getMisSolicitudes, getSolicitud } from '../../services/solicitudesService.js'
import { formatFechaHora } from '../../utils/fechas.js'

// El detalle (bloque 12A) no dice si la oferta sigue vigente: para el cliente se toma `offerExpiresAt` de
// su listado (bloque 10), así se sabe si espera la respuesta o si tiene que elegir otro técnico.
async function cargarParaCliente(id) {
  const [solicitud, mias] = await Promise.all([getSolicitud(id), getMisSolicitudes()])
  return { ...solicitud, offerExpiresAt: mias.find((s) => s.id === id)?.offerExpiresAt ?? null }
}

// Figma: sin diseño todavía (PROVISORIO, sigue el estilo de C1 y T1).
// Lo que se ve depende de quién consulta (contrato, bloques 12A y 12B):
// - Cliente: su solicitud y, cuando el técnico acepta, su nombre y teléfono.
// - Técnico con la oferta: la solicitud con el barrio, y Aceptar o Rechazar.
// - Técnico asignado: además la dirección exacta y el teléfono del cliente, solo en ACCEPTED e IN_PROGRESS (D-043).
export default function SolicitudDetalle() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const esCliente = user.role === ROLES.CLIENTE
  const cargar = useCallback(() => (esCliente ? cargarParaCliente(id) : getSolicitud(id)), [esCliente, id])
  const { data: solicitud, loading, error, recargar } = useAsync(cargar)
  // Si la oferta vence con la pantalla abierta, se actualiza para mostrar "Elegir otro técnico".
  useRecargarAlVencer([solicitud?.offerExpiresAt], recargar)

  const acciones = useAccionesTecnico(({ accion, ok }) => {
    // Después de rechazar, el técnico ya no tiene acceso a la solicitud: vuelve a la lista.
    if (accion === 'rechazar' && ok) navigate('/solicitudes', { state: { aviso: MENSAJES.ofertaRechazada } })
    else recargar()
  })

  return (
    <div className="mx-auto flex max-w-200 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <Link
        to="/solicitudes"
        className="flex h-11 items-center gap-1.5 self-start text-body font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
        {esCliente ? 'Volver a mis solicitudes' : 'Volver a solicitudes'}
      </Link>

      {acciones.aviso}

      <CargaDatos loading={loading} error={error} texto="Cargando la solicitud…">
        {solicitud && (
          <>
            <Encabezado solicitud={solicitud} />
            {esCliente ? (
              <DetalleCliente solicitud={solicitud} onCambio={recargar} />
            ) : (
              <DetalleTecnico solicitud={solicitud} onAccion={acciones.pedir} />
            )}
            <Historial solicitud={solicitud} />
          </>
        )}
      </CargaDatos>

      {acciones.dialogo}
    </div>
  )
}

function Encabezado({ solicitud }) {
  const icono = ESPECIALIDADES.find((e) => e.value === solicitud.category)?.icono
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {icono && (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-subtle">
              <img src={icono} alt="" className="h-6 w-6" />
            </span>
          )}
          <h1 className="text-h4 text-ink lg:text-h3">{getEspecialidadLabel(solicitud.category)}</h1>
        </div>
        <EstadoBadge estado={solicitud.status} />
      </div>
      <Bloque titulo="El problema">
        <p className="text-body break-words whitespace-pre-line text-ink">{solicitud.description}</p>
        <p className="text-body-sm text-ink-muted">Horario preferido: {getHorarioLabel(solicitud.preferredTime)}</p>
      </Bloque>
    </div>
  )
}

function Bloque({ titulo, children }) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-surface-200 bg-surface-100 p-5 lg:p-6">
      <h2 className="text-h5 text-ink">{titulo}</h2>
      {children}
    </section>
  )
}

function Barrio({ solicitud }) {
  return (
    <p className="flex items-center gap-1.5 text-body text-ink">
      <MapPin className="h-4.5 w-4.5 shrink-0 text-ink-muted" aria-hidden="true" />
      {solicitud.neighborhoodName}, CABA
    </p>
  )
}

function Telefono({ numero }) {
  return (
    <a
      href={`tel:${numero}`}
      className="flex items-center gap-1.5 self-start text-body font-semibold text-primary hover:underline"
    >
      <Phone className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
      {numero}
    </a>
  )
}

// --- Cliente ---

function DetalleCliente({ solicitud, onCambio }) {
  const [confirmando, setConfirmando] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [errorCancelar, setErrorCancelar] = useState('')
  const [aviso, setAviso] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const pendiente = solicitud.status === ESTADOS_SOLICITUD.PENDIENTE
  // Misma condición que en Mis solicitudes: sin técnico asignado y sin oferta vigente.
  const sinTecnico = pendiente && !solicitud.technicianId && !solicitud.offerExpiresAt

  const confirmarCancelar = async () => {
    setCancelando(true)
    setErrorCancelar('')
    setErrorAccion('')
    try {
      await cancelarSolicitud(solicitud.id)
      setConfirmando(false)
      setAviso(MENSAJES.solicitudCancelada)
      onCambio()
    } catch (err) {
      // 409: cambió de estado mientras tanto (por ejemplo, el técnico la aceptó). Se cierra el diálogo, se
      // explica y se vuelve a pedir la solicitud para mostrar su estado actual.
      if (err.status === 409) {
        setConfirmando(false)
        setErrorAccion(err.message)
        onCambio()
      } else {
        setErrorCancelar(err.message)
      }
    } finally {
      setCancelando(false)
    }
  }

  return (
    <>
      {errorAccion && <Alert variant="error">{errorAccion}</Alert>}
      {aviso && <Alert variant="success">{aviso}</Alert>}

      <Bloque titulo="Técnico">
        {solicitud.technicianName ? (
          <>
            <p className="text-body font-semibold text-ink">{solicitud.technicianName}</p>
            {solicitud.technicianPhone && <Telefono numero={solicitud.technicianPhone} />}
            {solicitud.technicianPhone &&
              [ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO].includes(solicitud.status) && (
                <p className="text-body-sm text-ink-muted">Comunicate para coordinar la visita.</p>
              )}
          </>
        ) : pendiente ? (
          <p className="text-body text-ink">
            {sinTecnico
              ? MENSAJES.solicitudSinTecnico
              : `Esperando la respuesta del técnico hasta el ${formatFechaHora(solicitud.offerExpiresAt)}. Si no responde, podés elegir otro desde esta pantalla.`}
          </p>
        ) : (
          <p className="text-body text-ink-muted">Sin técnico asignado.</p>
        )}
      </Bloque>

      <Bloque titulo="Dónde">
        <Barrio solicitud={solicitud} />
        <p className="flex gap-1.5 text-body-sm text-ink-muted">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          La dirección exacta solo la ve el técnico que acepta tu solicitud.
        </p>
      </Bloque>

      {pendiente && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            {sinTecnico && (
              <ButtonLink to={`/solicitudes/${solicitud.id}/elegir-tecnico`}>Elegir otro técnico</ButtonLink>
            )}
            <Button type="button" variant="danger" onClick={() => setConfirmando(true)}>
              Cancelar solicitud
            </Button>
          </div>
          {/* D-025: solo el cliente cancela, y solo mientras está pendiente. */}
          <p className="text-body-sm text-ink-muted">
            Podés cancelarla mientras esté Pendiente. Una vez que el técnico la acepta, ya no se puede cancelar desde la
            app.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmando}
        title="¿Cancelar la solicitud?"
        confirmLabel="Sí, cancelar"
        variant="danger"
        loading={cancelando}
        error={errorCancelar}
        onConfirm={confirmarCancelar}
        onClose={() => {
          setConfirmando(false)
          setErrorCancelar('')
        }}
      >
        <p>
          Vas a cancelar tu solicitud de {getEspecialidadLabel(solicitud.category).toLowerCase()}. Si el técnico todavía
          no respondió, deja de verla. Esta acción no se puede deshacer.
        </p>
      </ConfirmDialog>
    </>
  )
}

// --- Técnico ---

function DetalleTecnico({ solicitud, onAccion }) {
  const { status, address, clientPhone } = solicitud

  return (
    <>
      <Bloque titulo="Dónde">
        <Barrio solicitud={solicitud} />
        {address ? (
          <div className="flex flex-col gap-1 text-body text-ink">
            <p className="font-semibold">
              {address.street} {address.streetNumber}
              {[address.floor && `Piso ${address.floor}`, address.apartment && `Depto. ${address.apartment}`]
                .filter(Boolean)
                .map((parte) => `, ${parte}`)
                .join('')}
            </p>
            {address.directions && <p className="text-body-sm text-ink-muted">{address.directions}</p>}
          </div>
        ) : (
          <p className="flex gap-1.5 text-body-sm text-ink-muted">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {status === ESTADOS_SOLICITUD.PENDIENTE
              ? 'La dirección exacta y el teléfono del cliente se ven cuando aceptás la solicitud.'
              : 'La dirección exacta y el teléfono del cliente ya no están disponibles.'}
          </p>
        )}
      </Bloque>

      {clientPhone && (
        <Bloque titulo="Cliente">
          <Telefono numero={clientPhone} />
          <p className="text-body-sm text-ink-muted">Comunicate para coordinar la visita.</p>
        </Bloque>
      )}

      <AccionesTecnico solicitud={solicitud} onAccion={onAccion} />
    </>
  )
}

function AccionesTecnico({ solicitud, onAccion }) {
  if (solicitud.status === ESTADOS_SOLICITUD.PENDIENTE) {
    return (
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="button" onClick={() => onAccion('aceptar', solicitud)}>
          Aceptar
        </Button>
        <Button type="button" variant="danger" onClick={() => onAccion('rechazar', solicitud)}>
          Rechazar
        </Button>
      </div>
    )
  }
  if (solicitud.status === ESTADOS_SOLICITUD.ACEPTADA) {
    return (
      <Button type="button" onClick={() => onAccion('iniciar', solicitud)} className="sm:self-start">
        Marcar en curso
      </Button>
    )
  }
  if (solicitud.status === ESTADOS_SOLICITUD.EN_CURSO) {
    return (
      <Button type="button" onClick={() => onAccion('completar', solicitud)} className="sm:self-start">
        Marcar completado
      </Button>
    )
  }
  return null
}

// --- Fechas de cada paso ---

function Historial({ solicitud }) {
  const eventos = [
    { etiqueta: 'Creada', fecha: solicitud.createdAt },
    { etiqueta: 'Aceptada', fecha: solicitud.acceptedAt },
    { etiqueta: 'Completada', fecha: solicitud.completedAt },
    { etiqueta: 'Cancelada', fecha: solicitud.cancelledAt },
  ].filter((e) => e.fecha)

  return (
    <Bloque titulo="Historial">
      <ol className="flex flex-col gap-2">
        {eventos.map(({ etiqueta, fecha }) => (
          <li key={etiqueta} className="flex justify-between gap-4 text-body-sm">
            <span className="text-ink">{etiqueta}</span>
            <span className="text-ink-muted">{formatFechaHora(fecha)}</span>
          </li>
        ))}
      </ol>
    </Bloque>
  )
}
