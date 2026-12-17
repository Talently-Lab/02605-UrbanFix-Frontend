import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import CargaDatos from '../../components/dashboard/CargaDatos.jsx'
import ListaConDetalle from '../../components/solicitudes/ListaConDetalle.jsx'
import SolicitudCard from '../../components/solicitudes/SolicitudCard.jsx'
import Alert from '../../components/ui/Alert.jsx'
import ButtonLink from '../../components/ui/ButtonLink.jsx'
import ChipsSeleccion from '../../components/ui/ChipsSeleccion.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { EsqueletoLista } from '../../components/ui/Esqueleto.jsx'
import { ESTADOS_SOLICITUD } from '../../constants/solicitudes.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useEsEscritorio } from '../../hooks/useEsEscritorio.js'
import { useAvisoDeNavegacion } from '../../hooks/useAvisoDeNavegacion.js'
import { useRecargarAlVencer } from '../../hooks/useRecargarAlVencer.js'
import { getMisSolicitudes } from '../../services/solicitudesService.js'
import { formatFechaHoraBreve } from '../../utils/fechas.js'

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

// El próximo paso de cada solicitud (Design QA, C4; textos a revisar con marketing). El detalle tiene el nombre
// y el teléfono del técnico.
function textoEstado(s) {
  switch (s.status) {
    case ESTADOS_SOLICITUD.PENDIENTE:
      return s.offerExpiresAt
        ? `Esperando respuesta hasta el ${formatFechaHoraBreve(s.offerExpiresAt)}`
        : 'Sin técnico asignado. Elegí otro técnico para continuar.'
    case ESTADOS_SOLICITUD.ACEPTADA:
      return 'El técnico aceptó tu solicitud'
    case ESTADOS_SOLICITUD.EN_CURSO:
      return 'El técnico está trabajando'
    case ESTADOS_SOLICITUD.COMPLETADA:
      return 'El técnico terminó el trabajo'
    default:
      return 'Esta solicitud fue cancelada'
  }
}

// Figma C4 - Mis solicitudes (cliente). Filtro por estado; cada tarjeta lleva al detalle, que es donde se cancela
// (D-025). Si quedó sin oferta, la tarjeta suma "Elegir otro técnico".
export default function MisSolicitudes() {
  const { data, loading, error, recargar } = useAsync(getMisSolicitudes)
  const aviso = useAvisoDeNavegacion()
  const [filtro, setFiltro] = useState(TODAS)
  const [searchParams] = useSearchParams()
  const esEscritorio = useEsEscritorio()

  // Cuando vence una oferta con la pantalla abierta, se actualiza para mostrar "Elegir otro técnico".
  useRecargarAlVencer(
    (data ?? []).map((s) => s.offerExpiresAt),
    recargar,
  )

  const solicitudes = [...(data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const visibles = filtro === TODAS ? solicitudes : solicitudes.filter((s) => s.status === filtro)
  // Escritorio: la seleccionada (?ver=id) se ve al costado; si no hay ninguna elegida, la primera de la lista.
  const seleccionadaId = visibles.find((s) => s.id === searchParams.get('ver'))?.id ?? visibles[0]?.id
  const filtros = FILTROS.map((f) => {
    const cantidad = f.value === TODAS ? solicitudes.length : solicitudes.filter((s) => s.status === f.value).length
    return { ...f, label: `${f.label} (${cantidad})` }
  })

  const lista = (
    <ul className="flex flex-col gap-4">
      {visibles.map((s) => (
        <li key={s.id}>
          <SolicitudCard
            solicitud={s}
            estado={textoEstado(s)}
            destacarEstado={sinTecnico(s)}
            to={esEscritorio ? `?ver=${s.id}` : `/solicitudes/${s.id}`}
            seleccionada={esEscritorio && s.id === seleccionadaId}
          >
            {sinTecnico(s) && (
              <ButtonLink to={`/solicitudes/${s.id}/elegir-tecnico`} className="w-full sm:w-auto">
                Elegir otro técnico
              </ButtonLink>
            )}
          </SolicitudCard>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="mx-auto flex max-w-260 flex-col gap-6 px-4 pt-2 pb-8 lg:max-w-300 lg:gap-10 lg:px-10 lg:pt-4 lg:pb-14">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-h4 text-ink lg:text-h3">Mis solicitudes</h1>
          <p className="text-body text-ink-muted">Seguí el estado de cada pedido y elegí otro técnico si hace falta.</p>
        </div>
        <ButtonLink to="/solicitudes/nueva" size="cta" className="w-full shrink-0 lg:w-auto">
          <Plus className="h-4.5 w-4.5" aria-hidden="true" />
          Crear solicitud
        </ButtonLink>
      </div>

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <CargaDatos loading={loading} error={error} esqueleto={<EsqueletoLista />}>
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
                  conMarca={false}
                />
              </div>
            </fieldset>

            {visibles.length === 0 ? (
              <EmptyState title="No hay solicitudes con este estado" />
            ) : esEscritorio ? (
              <ListaConDetalle seleccionadaId={seleccionadaId} onCambio={recargar}>
                {lista}
              </ListaConDetalle>
            ) : (
              lista
            )}
          </>
        )}
      </CargaDatos>
    </div>
  )
}
