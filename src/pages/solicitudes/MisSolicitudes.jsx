import { Plus } from 'lucide-react'
import { useState } from 'react'
import CargaDatos from '../../components/dashboard/CargaDatos.jsx'
import SolicitudCard from '../../components/solicitudes/SolicitudCard.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Button from '../../components/ui/Button.jsx'
import ButtonLink from '../../components/ui/ButtonLink.jsx'
import ChipsSeleccion from '../../components/ui/ChipsSeleccion.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { getEspecialidadLabel } from '../../constants/especialidades.js'
import { MENSAJES } from '../../constants/mensajes.js'
import { ESTADOS_SOLICITUD } from '../../constants/solicitudes.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useAvisoDeNavegacion } from '../../hooks/useAvisoDeNavegacion.js'
import { useRecargarAlVencer } from '../../hooks/useRecargarAlVencer.js'
import { cancelarSolicitud, getMisSolicitudes } from '../../services/solicitudesService.js'
import { formatFechaHora } from '../../utils/fechas.js'

const TODAS = 'TODAS'

const FILTROS = [
  { value: TODAS, label: 'Todas' },
  { value: ESTADOS_SOLICITUD.PENDIENTE, label: 'Pendientes' },
  { value: ESTADOS_SOLICITUD.ACEPTADA, label: 'Aceptadas' },
  { value: ESTADOS_SOLICITUD.EN_CURSO, label: 'En curso' },
  { value: ESTADOS_SOLICITUD.COMPLETADA, label: 'Completadas' },
  { value: ESTADOS_SOLICITUD.CANCELADA, label: 'Canceladas' },
]

// PENDING sin técnico y sin oferta vigente: hay que elegir otro técnico (RN-008). Es la condición que definió
// backend; `acceptedAt` no se mira. No se sabe el motivo (rechazo, vencimiento u otro), así que no se nombra.
const sinTecnico = (s) => s.status === ESTADOS_SOLICITUD.PENDIENTE && !s.technicianId && !s.offerExpiresAt

// La línea que explica en qué está cada solicitud. El nombre del técnico llega recién cuando acepta (RN-015).
function textoEstado(s) {
  switch (s.status) {
    case ESTADOS_SOLICITUD.PENDIENTE:
      return s.offerExpiresAt
        ? `Esperando la respuesta del técnico hasta el ${formatFechaHora(s.offerExpiresAt)}.`
        : MENSAJES.solicitudSinTecnico
    case ESTADOS_SOLICITUD.ACEPTADA:
      return `${s.technicianName} aceptó tu solicitud. Coordiná la visita: el teléfono está en el detalle.`
    case ESTADOS_SOLICITUD.EN_CURSO:
      return `${s.technicianName} está trabajando en tu solicitud.`
    case ESTADOS_SOLICITUD.COMPLETADA:
      return `${s.technicianName} terminó el trabajo.`
    default:
      return 'Esta solicitud fue cancelada.'
  }
}

// Figma C4 - Mis solicitudes (cliente). Filtro por estado, y desde cada tarjeta: ver el detalle, elegir otro
// técnico si quedó sin oferta y cancelar mientras está pendiente (D-025).
export default function MisSolicitudes() {
  const { data, loading, error, recargar } = useAsync(getMisSolicitudes)
  const avisoInicial = useAvisoDeNavegacion()
  const [aviso, setAviso] = useState(null)
  const [filtro, setFiltro] = useState(TODAS)
  const [aCancelar, setACancelar] = useState(null)
  const [cancelando, setCancelando] = useState(false)
  const [errorCancelar, setErrorCancelar] = useState('')
  // Error de una acción que ya no se puede reintentar (la solicitud cambió de estado): va arriba de la lista.
  const [errorAccion, setErrorAccion] = useState('')

  // Cuando vence una oferta con la pantalla abierta, se actualiza para mostrar "Elegir otro técnico".
  useRecargarAlVencer((data ?? []).map((s) => s.offerExpiresAt), recargar)

  const solicitudes = [...(data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const visibles = filtro === TODAS ? solicitudes : solicitudes.filter((s) => s.status === filtro)
  const filtros = FILTROS.map((f) => {
    const cantidad = f.value === TODAS ? solicitudes.length : solicitudes.filter((s) => s.status === f.value).length
    return { ...f, label: `${f.label} (${cantidad})` }
  })

  const cerrarCancelar = () => {
    setACancelar(null)
    setErrorCancelar('')
  }

  const confirmarCancelar = async () => {
    setCancelando(true)
    setErrorCancelar('')
    setErrorAccion('')
    try {
      await cancelarSolicitud(aCancelar.id)
      cerrarCancelar()
      setAviso(MENSAJES.solicitudCancelada)
      recargar()
    } catch (err) {
      // 409: cambió de estado mientras tanto (por ejemplo, el técnico la aceptó). Reintentar no sirve: se cierra
      // el diálogo, se explica arriba y se actualiza la lista. Otro error (red) se muestra en el diálogo.
      if (err.status === 409) {
        cerrarCancelar()
        setAviso(null)
        setErrorAccion(err.message)
      } else {
        setErrorCancelar(err.message)
      }
      recargar()
    } finally {
      setCancelando(false)
    }
  }

  const avisoVisible = aviso ?? avisoInicial

  return (
    <div className="mx-auto flex max-w-260 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-h4 text-ink lg:text-h3">Mis solicitudes</h1>
          <p className="text-body text-ink-muted">Seguí el estado de cada pedido y elegí otro técnico si hace falta.</p>
        </div>
        <ButtonLink to="/solicitudes/nueva" variant="accent" size="cta" className="w-full shrink-0 lg:w-auto">
          <Plus className="h-4.5 w-4.5" aria-hidden="true" />
          Crear solicitud
        </ButtonLink>
      </div>

      {errorAccion && <Alert variant="error">{errorAccion}</Alert>}
      {!errorAccion && avisoVisible && <Alert variant="success">{avisoVisible}</Alert>}

      <CargaDatos loading={loading} error={error}>
        {solicitudes.length === 0 ? (
          <EmptyState
            title="Todavía no tenés solicitudes"
            description="Cuando crees una, vas a poder seguir su estado desde acá."
            action={<ButtonLink to="/solicitudes/nueva">Crear una solicitud</ButtonLink>}
          />
        ) : (
          <>
            <fieldset>
              <legend className="sr-only">Filtrar por estado</legend>
              {/* En celular los chips se desplazan de costado en vez de ocupar varias filas. */}
              <div className="-mx-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
                <ChipsSeleccion
                  name="estado"
                  options={filtros}
                  value={filtro}
                  onChange={(e) => setFiltro(e.target.value)}
                  enUnaFila
                />
              </div>
            </fieldset>

            {visibles.length === 0 ? (
              <EmptyState title="No hay solicitudes con este estado" />
            ) : (
              <ul className="grid gap-4 lg:grid-cols-2">
                {visibles.map((s) => (
                  <li key={s.id}>
                    <SolicitudCard solicitud={s} estado={textoEstado(s)} destacarEstado={sinTecnico(s)}>
                      {sinTecnico(s) && (
                        <ButtonLink to={`/solicitudes/${s.id}/elegir-tecnico`} className="w-full sm:w-auto">
                          Elegir otro técnico
                        </ButtonLink>
                      )}
                      <ButtonLink to={`/solicitudes/${s.id}`} variant="secondary" className="flex-1 sm:flex-none">
                        Ver detalle
                      </ButtonLink>
                      {s.status === ESTADOS_SOLICITUD.PENDIENTE && (
                        <Button
                          type="button"
                          variant="danger"
                          onClick={() => setACancelar(s)}
                          className="flex-1 sm:flex-none"
                        >
                          Cancelar
                        </Button>
                      )}
                    </SolicitudCard>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </CargaDatos>

      <ConfirmDialog
        open={Boolean(aCancelar)}
        title="¿Cancelar la solicitud?"
        confirmLabel="Sí, cancelar"
        variant="danger"
        loading={cancelando}
        error={errorCancelar}
        onConfirm={confirmarCancelar}
        onClose={cerrarCancelar}
      >
        {aCancelar && (
          <p>
            Vas a cancelar tu solicitud de {getEspecialidadLabel(aCancelar.category).toLowerCase()}. Si el técnico
            todavía no respondió, deja de verla. Esta acción no se puede deshacer.
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
