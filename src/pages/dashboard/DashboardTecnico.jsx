import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import CargaDatos from '../../components/dashboard/CargaDatos.jsx'
import ResumenEstados from '../../components/dashboard/ResumenEstados.jsx'
import Seccion, { VerTodas } from '../../components/dashboard/Seccion.jsx'
import EstadoBadge from '../../components/EstadoBadge.jsx'
import DatosDeContacto from '../../components/solicitudes/DatosDeContacto.jsx'
import Badge from '../../components/ui/Badge.jsx'
import Button from '../../components/ui/Button.jsx'
import ButtonLink from '../../components/ui/ButtonLink.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { EsqueletoLista, EsqueletoTarjeta } from '../../components/ui/Esqueleto.jsx'
import { getEspecialidadLabel } from '../../constants/especialidades.js'
import { MENSAJES } from '../../constants/mensajes.js'
import { ESTADOS_SOLICITUD } from '../../constants/solicitudes.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { useAccionesTecnico } from '../../hooks/useAccionesTecnico.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useRecargarAlVencer } from '../../hooks/useRecargarAlVencer.js'
import { getMisTrabajos, getSolicitudesParaRevisar } from '../../services/solicitudesService.js'
import { horasRestantes, primerNombre } from '../../utils/fechas.js'

// Aceptada y En curso cuentan como trabajo activo; el técnico tiene como máximo uno (definición 4B).
const ESTADOS_ACTIVOS = [ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO]

// "Mis trabajos" no tiene pantalla propia: el trabajo activo y el historial están en /solicitudes.
const RUTA_TRABAJOS = '/solicitudes'

// Figma T1 - Dashboard técnico y T1 - Dashboard técnico - mobile.
export default function DashboardTecnico() {
  const { user } = useAuth()
  // Cada sección carga por separado: si falla una (por ejemplo, un endpoint que Backend todavía no
  // publicó), la otra se sigue viendo.
  const paraRevisar = useAsync(getSolicitudesParaRevisar)
  const trabajos = useAsync(getMisTrabajos)
  // Después de cada acción (o de un error, por ejemplo si la oferta ya no está disponible) se actualizan las dos listas.
  const acciones = useAccionesTecnico(() => {
    paraRevisar.recargar()
    trabajos.recargar()
  })
  // Cuando vence una oferta con la pantalla abierta, deja de mostrarse (ya no se puede aceptar).
  useRecargarAlVencer(
    (paraRevisar.data ?? []).map((s) => s.offer?.expiresAt),
    paraRevisar.recargar,
  )

  return (
    <div className="mx-auto flex max-w-260 flex-col gap-10 px-4 pb-8 lg:gap-8 lg:px-10 lg:pt-4 lg:pb-14">
      <div className="flex flex-col gap-2">
        <h1 className="flex items-center gap-1 text-h4 text-ink lg:text-h3">
          Hola, {primerNombre(user.name)}
          <ShieldCheck className="hidden h-6 w-6 text-primary lg:block" aria-hidden="true" />
          <span className="sr-only">(cuenta aprobada)</span>
        </h1>
        <p className="text-input leading-6 text-ink-muted lg:text-body">
          Revisá las solicitudes que te enviaron. Podés tener un trabajo activo a la vez.
        </p>
        <div className="mt-2 lg:hidden">
          <Pill fondo="bg-success-subtle" punto="bg-success">
            Cuenta aprobada
          </Pill>
        </div>
      </div>
      {acciones.aviso}
      <Contenido paraRevisar={paraRevisar} trabajos={trabajos} onAccion={acciones.pedir} />
      {acciones.dialogo}
    </div>
  )
}

// `paraRevisar` y `trabajos` son el estado de cada pedido: { data, loading, error }.
// `onAccion(accion, solicitud)` abre la confirmación de aceptar, rechazar, iniciar o completar.
function Contenido({ paraRevisar, trabajos, onAccion }) {
  const ofertas = paraRevisar.data
  const asignados = trabajos.data
  const activo = asignados?.find((t) => ESTADOS_ACTIVOS.includes(t.status))

  return (
    <>
      {ofertas?.length > 0 && <AvisoParaRevisar cantidad={ofertas.length} />}

      {/* El resumen combina las dos listas: solo se muestra si cargaron las dos. */}
      {ofertas && asignados && <Resumen paraRevisar={ofertas.length} trabajos={asignados} />}

      <CargaDatos loading={trabajos.loading} error={trabajos.error} esqueleto={<EsqueletoTarjeta />}>
        <TrabajoActivo trabajo={activo} onAccion={onAccion} />
      </CargaDatos>

      <Seccion titulo="Solicitudes para revisar" action={ofertas?.length > 0 && <VerTodas to="/solicitudes" />}>
        <CargaDatos
          loading={paraRevisar.loading}
          error={paraRevisar.error}
          esqueleto={
            <div className="lg:p-6">
              <EsqueletoLista cantidad={2} />
            </div>
          }
        >
          {ofertas?.length > 0 ? (
            <ListaParaRevisar solicitudes={ofertas} onAccion={onAccion} />
          ) : (
            <EmptyState
              className="lg:m-6"
              title="No tenés solicitudes para responder"
              description={
                activo
                  ? MENSAJES.sinSolicitudesConTrabajoActivo
                  : 'Cuando un cliente te elija, la vas a ver acá. Tenés 24 horas para responder cada una.'
              }
            />
          )}
        </CargaDatos>
      </Seccion>
    </>
  )
}

function Resumen({ paraRevisar, trabajos }) {
  const enCurso = trabajos.filter((t) => t.status === ESTADOS_SOLICITUD.EN_CURSO).length
  const completadas = trabajos.filter((t) => t.status === ESTADOS_SOLICITUD.COMPLETADA).length
  return (
    <>
      <ResumenEstados
        className="hidden lg:grid"
        estados={[
          { estado: ESTADOS_SOLICITUD.PENDIENTE, cantidad: paraRevisar },
          { estado: ESTADOS_SOLICITUD.EN_CURSO, cantidad: enCurso },
          { estado: ESTADOS_SOLICITUD.COMPLETADA, cantidad: completadas },
        ]}
      />
      {/* Celular: filas con la etiqueta a la izquierda y el número a la derecha (Figma T1 mobile). */}
      <ul className="flex flex-col gap-4 lg:hidden">
        <FilaResumen etiqueta="Para revisar" cantidad={paraRevisar} fondo="bg-warning-subtle" punto="bg-warning" />
        {/* Sin variable en el Figma: #FDEBDC (naranja claro). */}
        <FilaResumen etiqueta="En curso" cantidad={enCurso} fondo="bg-[#fdebdc]" punto="bg-accent" />
        <FilaResumen etiqueta="Completados" cantidad={completadas} fondo="bg-success-subtle" punto="bg-success" />
      </ul>
    </>
  )
}

// Pill con punto de color y texto Medium 13 (Figma T1 mobile).
function Pill({ fondo, punto, children }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[0.8125rem] leading-5 font-medium text-ink ${fondo}`}
    >
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${punto}`} />
      {children}
    </span>
  )
}

function FilaResumen({ etiqueta, cantidad, fondo, punto }) {
  return (
    <li className="flex items-center justify-between rounded-xl border border-surface-200 bg-surface-100 px-4 py-3">
      <Badge className={fondo} dotClassName={punto}>
        <span className="text-[0.8125rem] leading-5 font-medium">{etiqueta}</span>
      </Badge>
      <span className="text-[1.5rem] leading-8 font-bold text-ink">{cantidad}</span>
    </li>
  )
}

// En el Figma la alerta solo está en escritorio.
function AvisoParaRevisar({ cantidad }) {
  const titulo = cantidad === 1 ? 'Tenés 1 solicitud para revisar' : `Tenés ${cantidad} solicitudes para revisar`
  return (
    <section className="hidden items-center gap-6 rounded-xl bg-warning-subtle px-7 py-6 lg:flex">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-h5 font-bold text-sobre-oscuro"
      >
        !
      </span>
      <div className="flex flex-1 flex-col gap-1">
        <h2 className="text-h5 text-ink">{titulo}</h2>
        <p className="text-body text-ink">
          Tenés 24 horas para responder cada una. Si no respondés, vuelven al cliente para que elija a otro técnico.
        </p>
      </div>
      <ButtonLink to="/solicitudes" className="shrink-0">
        Revisar
      </ButtonLink>
    </section>
  )
}

// Iniciar cuando está aceptado y Completar cuando está en curso (bloques 17 y 18).
const SIGUIENTE_PASO = {
  [ESTADOS_SOLICITUD.ACEPTADA]: { accion: 'iniciar', label: 'Marcar en curso' },
  [ESTADOS_SOLICITUD.EN_CURSO]: { accion: 'completar', label: 'Marcar completado' },
}

function TrabajoActivo({ trabajo, onAccion }) {
  const siguiente = trabajo && SIGUIENTE_PASO[trabajo.status]
  return (
    <section
      className={`relative flex flex-col gap-4 rounded-xl border border-surface-200 bg-surface-100 p-5 lg:p-6 ${
        trabajo
          ? 'transition-colors hover:border-border has-focus-visible:outline-2 has-focus-visible:outline-primary'
          : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[1.1875rem] leading-7 font-semibold text-ink lg:text-h4">Trabajo activo</h2>
        <span className="lg:hidden">
          {trabajo ? (
            <EstadoBadge estado={trabajo.status} />
          ) : (
            <Pill fondo="bg-neutral-subtle" punto="bg-neutral">
              Sin trabajo activo
            </Pill>
          )}
        </span>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {trabajo ? (
          <div className="flex flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
              {/* Toda la tarjeta abre el detalle (Design QA del técnico, punto 6): el link se estira sobre ella. */}
              <Link
                to={`/solicitudes/${trabajo.id}`}
                className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
              >
                {getEspecialidadLabel(trabajo.category)}
              </Link>
              <span className="hidden lg:inline">
                <EstadoBadge estado={trabajo.status} />
              </span>
            </span>
            <span className="text-body text-ink">{trabajo.description}</span>
            <span className="text-body-sm text-ink-muted">{trabajo.neighborhoodName}</span>
          </div>
        ) : (
          <p className="text-body text-ink">
            No tenés un trabajo activo. Cuando aceptes una solicitud, la vas a ver acá y en Mis trabajos.
          </p>
        )}
        <div className="relative z-10 order-last flex shrink-0 flex-col gap-2 sm:flex-row lg:order-0">
          {siguiente ? (
            <Button type="button" onClick={() => onAccion(siguiente.accion, trabajo)} className="w-full lg:w-auto">
              {siguiente.label}
            </Button>
          ) : (
            <ButtonLink to={RUTA_TRABAJOS} className="w-full lg:w-auto">
              Ver en mis trabajos
            </ButtonLink>
          )}
        </div>
        <p className="rounded-[10px] bg-primary-subtle px-4 py-3 text-body text-ink lg:hidden">
          Solo podés tener un trabajo activo a la vez. Mientras lo tengas, no recibís solicitudes nuevas ni podés
          aceptar otras.
        </p>
      </div>

      {trabajo && (
        <div className="relative z-10">
          <DatosDeContacto solicitudId={trabajo.id} />
        </div>
      )}

      <p className="hidden rounded-[10px] bg-primary-subtle px-4 py-3 text-body text-ink lg:block">
        Solo podés tener un trabajo activo a la vez. Mientras lo tengas, no recibís solicitudes nuevas ni podés aceptar
        otras.
      </p>
    </section>
  )
}

// El horario preferido se muestra junto a la descripción (HU-020, RN-029). Es solo informativo.
const HORARIO_PARA_TECNICO = {
  MORNING: 'Prefiere a la mañana',
  AFTERNOON: 'Prefiere a la tarde',
  ANY: 'Cualquier horario',
}

// Cada solicitud con Aceptar y Rechazar (los dos piden confirmación) y el link al detalle.
// Celular: tarjetas con los botones abajo. Escritorio: filas con los botones a la derecha.
function ListaParaRevisar({ solicitudes, onAccion }) {
  return (
    <ul className="flex flex-col gap-4 lg:gap-0 lg:divide-y lg:divide-surface-200">
      {solicitudes.map((s) => {
        const horas = horasRestantes(s.offer.expiresAt)
        return (
          <li
            key={s.id}
            className="flex flex-col gap-3 rounded-xl border border-surface-200 bg-surface-100 p-4 lg:flex-row lg:items-center lg:justify-between lg:rounded-none lg:border-0 lg:px-6"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <Link
                to={`/solicitudes/${s.id}`}
                className="text-body font-semibold break-words text-ink hover:text-primary hover:underline"
              >
                {s.description}
              </Link>
              <span className="text-body-sm text-ink-muted">
                {getEspecialidadLabel(s.category)} · {s.neighborhoodName} · {HORARIO_PARA_TECNICO[s.preferredTime]} ·
                quedan {horas} h<span className="hidden lg:inline"> para responder</span>
              </span>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button type="button" onClick={() => onAccion('aceptar', s)} className="flex-1 lg:flex-none">
                Aceptar
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => onAccion('rechazar', s)}
                className="flex-1 lg:flex-none"
              >
                Rechazar
              </Button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
