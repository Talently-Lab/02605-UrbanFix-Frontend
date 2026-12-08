import { ChevronLeft, MapPin } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import CargaDatos from '../../components/dashboard/CargaDatos.jsx'
import TecnicoCard from '../../components/solicitudes/TecnicoCard.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Button from '../../components/ui/Button.jsx'
import ButtonLink from '../../components/ui/ButtonLink.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { getEspecialidadLabel } from '../../constants/especialidades.js'
import { MENSAJES } from '../../constants/mensajes.js'
import { ESTADOS_SOLICITUD } from '../../constants/solicitudes.js'
import { useAsync } from '../../hooks/useAsync.js'
import { PROBLEMAS } from '../../services/apiError.js'
import { buscarTecnicos, enviarOferta, getSolicitud } from '../../services/solicitudesService.js'

// Errores que significan "ese técnico ya no se puede elegir": se actualiza la lista para elegir otro.
const TECNICO_YA_NO_DISPONIBLE = [PROBLEMAS.TECNICO_NO_DISPONIBLE, PROBLEMAS.TECNICO_EXCLUIDO]

// Elegir otro técnico para una solicitud PENDING que quedó sin oferta vigente (contrato, bloque 13).
// La búsqueda con `requestId` ya excluye a quienes la rechazaron o la dejaron vencer (RN-008).
// PROVISORIO: no hay Figma de esta pantalla; reutiliza las tarjetas de C3 - Elegir técnico.
export default function ElegirTecnico() {
  const { id } = useParams()
  const navigate = useNavigate()
  const cargar = useCallback(async () => {
    const solicitud = await getSolicitud(id)
    const tecnicos = await buscarTecnicos({
      category: solicitud.category,
      neighborhoodId: solicitud.neighborhoodId,
      requestId: id,
    })
    return { solicitud, tecnicos }
  }, [id])
  const { data, loading, error, recargar } = useAsync(cargar)

  const [tecnicoId, setTecnicoId] = useState('')
  const [errorCampo, setErrorCampo] = useState('')
  const [formError, setFormError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const tecnicos = data?.tecnicos ?? []
  // Si el elegido desaparece de la lista al actualizarla, deja de contar como elegido.
  const tecnicoElegido = tecnicos.find((t) => t.id === tecnicoId)

  const handleEnviar = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!tecnicoElegido) {
      setErrorCampo(MENSAJES.tecnicoObligatorio)
      return
    }
    setEnviando(true)
    try {
      await enviarOferta(id, tecnicoElegido.id)
      navigate('/solicitudes', { state: { aviso: MENSAJES.ofertaEnviada } })
    } catch (err) {
      setFormError(err.message)
      if (TECNICO_YA_NO_DISPONIBLE.includes(err.type)) recargar()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto flex max-w-200 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <Link
        to="/solicitudes"
        className="flex h-11 items-center gap-1.5 self-start text-body font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
        Volver a mis solicitudes
      </Link>

      <CargaDatos loading={loading} error={error}>
        {data && (
          <Contenido
            solicitud={data.solicitud}
            tecnicos={tecnicos}
            tecnicoId={tecnicoElegido ? tecnicoId : ''}
            errorCampo={errorCampo}
            formError={formError}
            enviando={enviando}
            onElegir={(e) => {
              setTecnicoId(e.target.value)
              setErrorCampo('')
            }}
            onSubmit={handleEnviar}
          />
        )}
      </CargaDatos>
    </div>
  )
}

function Contenido({ solicitud, tecnicos, tecnicoId, errorCampo, formError, enviando, onElegir, onSubmit }) {
  const servicio = getEspecialidadLabel(solicitud.category)

  if (solicitud.status !== ESTADOS_SOLICITUD.PENDIENTE) {
    return (
      <EmptyState
        title="Esta solicitud ya no está pendiente"
        description="Solo se puede elegir otro técnico mientras la solicitud está pendiente."
        action={<ButtonLink to="/solicitudes">Ver mis solicitudes</ButtonLink>}
      />
    )
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-h4 text-ink lg:text-h3">Elegí otro técnico</h1>
        <p className="text-body text-ink-muted">
          Tu solicitud sigue pendiente. Elegí a quién enviársela: tiene 24 horas para responder. No aparecen los
          técnicos que ya la rechazaron o no respondieron a tiempo.
        </p>
      </div>

      <section className="flex flex-col gap-1 rounded-xl border border-surface-200 bg-surface-50 px-5 py-4">
        <h2 className="text-caption text-ink-muted">TU SOLICITUD</h2>
        <p className="text-h5 text-primary">{servicio}</p>
        <p className="text-body break-words text-ink">{solicitud.description}</p>
        <p className="flex items-center gap-1.5 text-body-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          {solicitud.neighborhoodName}, CABA
        </p>
      </section>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert variant="error">{formError}</Alert>}

        {tecnicos.length === 0 ? (
          <EmptyState
            title={MENSAJES.sinTecnicos(servicio, solicitud.neighborhoodName)}
            description="Volvé a intentar más tarde o cancelá la solicitud desde Mis solicitudes."
          />
        ) : (
          <fieldset className="flex flex-col gap-3" aria-describedby={errorCampo ? 'technicianId-error' : undefined}>
            <legend className="sr-only">Técnicos disponibles</legend>
            {tecnicos.map((tecnico) => (
              <TecnicoCard
                key={tecnico.id}
                tecnico={tecnico}
                name="technicianId"
                checked={tecnicoId === tecnico.id}
                onChange={onElegir}
              />
            ))}
            {errorCampo && (
              <p id="technicianId-error" className="text-body-sm text-danger">
                {errorCampo}
              </p>
            )}
          </fieldset>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <ButtonLink to="/solicitudes" variant="secondary">
            Cancelar
          </ButtonLink>
          <Button type="submit" loading={enviando} disabled={tecnicos.length === 0}>
            Enviar solicitud
          </Button>
        </div>
      </form>
    </>
  )
}
