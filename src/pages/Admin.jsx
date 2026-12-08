import { useCallback, useId, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import CargaDatos from '../components/dashboard/CargaDatos.jsx'
import EstadoBadge from '../components/EstadoBadge.jsx'
import Alert from '../components/ui/Alert.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import Select from '../components/ui/Select.jsx'
import { getEspecialidadLabel } from '../constants/especialidades.js'
import { MENSAJES } from '../constants/mensajes.js'
import { ESTADOS_SOLICITUD } from '../constants/solicitudes.js'
import { useAsync } from '../hooks/useAsync.js'
import { ROLE_LABELS, ROLES } from '../router/roles.js'
import { getUsuarios, reactivarUsuario, suspenderUsuario } from '../services/adminService.js'
import { PROBLEMAS } from '../services/apiError.js'
import { cancelarSolicitud, getTodasLasSolicitudes } from '../services/solicitudesService.js'
import { formatFechaCorta } from '../utils/fechas.js'

const PESTANAS = [
  { id: 'usuarios', label: 'Usuarios' },
  { id: 'solicitudes', label: 'Solicitudes' },
]

const ESTADOS_CUENTA = { ACTIVE: 'Activa', SUSPENDED: 'Suspendida' }

const ETIQUETAS_ESTADO = {
  [ESTADOS_SOLICITUD.PENDIENTE]: 'Pendiente',
  [ESTADOS_SOLICITUD.ACEPTADA]: 'Aceptada',
  [ESTADOS_SOLICITUD.EN_CURSO]: 'En curso',
  [ESTADOS_SOLICITUD.COMPLETADA]: 'Completada',
  [ESTADOS_SOLICITUD.CANCELADA]: 'Cancelada',
}

// El admin cancela desde PENDING o ACCEPTED (moderación, D-025) y, en casos excepcionales, desde IN_PROGRESS
// (D-026). Las completadas y las ya canceladas no se pueden cancelar.
const CANCELABLES = [ESTADOS_SOLICITUD.PENDIENTE, ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO]

// /admin: pestañas de Usuarios y Solicitudes. La pestaña elegida queda en la URL (?pestana=solicitudes) para
// poder compartirla y volver a ella. PROVISORIO: el admin no tiene Figma; sigue el estilo de C1 y T1.
export default function Admin() {
  const [searchParams, setSearchParams] = useSearchParams()
  const actual = PESTANAS.some((p) => p.id === searchParams.get('pestana')) ? searchParams.get('pestana') : 'usuarios'
  const baseId = useId()

  // Flechas izquierda y derecha para pasar de pestaña (patrón de pestañas de WAI-ARIA).
  const handleKeyDown = (e) => {
    const indice = PESTANAS.findIndex((p) => p.id === actual)
    const delta = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!delta) return
    const siguiente = PESTANAS[(indice + delta + PESTANAS.length) % PESTANAS.length]
    setSearchParams({ pestana: siguiente.id }, { replace: true })
    document.getElementById(`${baseId}-${siguiente.id}-tab`)?.focus()
  }

  return (
    <div className="mx-auto flex max-w-300 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <div className="flex flex-col gap-2">
        <h1 className="text-h4 text-ink lg:text-h3">Administración</h1>
        <p className="text-body text-ink-muted">
          Consultá y moderá las cuentas y las solicitudes. La aprobación de técnicos está en{' '}
          <Link to="/admin/tecnicos" className="font-semibold text-primary hover:underline">
            Técnicos
          </Link>
          .
        </p>
      </div>

      <div role="tablist" aria-label="Secciones de administración" className="flex gap-2 border-b border-border">
        {PESTANAS.map(({ id, label }) => (
          <button
            key={id}
            id={`${baseId}-${id}-tab`}
            type="button"
            role="tab"
            aria-selected={actual === id}
            aria-controls={`${baseId}-${id}-panel`}
            tabIndex={actual === id ? 0 : -1}
            onClick={() => setSearchParams({ pestana: id }, { replace: true })}
            onKeyDown={handleKeyDown}
            className={`-mb-px h-11 border-b-2 px-4 text-body font-semibold focus-visible:outline-2 focus-visible:outline-primary ${
              actual === id ? 'border-primary text-primary' : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-${actual}-panel`}
        aria-labelledby={`${baseId}-${actual}-tab`}
        className="flex flex-col gap-4"
      >
        {actual === 'usuarios' ? <PestanaUsuarios /> : <PestanaSolicitudes />}
      </div>
    </div>
  )
}

// --- Usuarios (contrato, bloques 20, 25 y 26) ---

// Solo se suspenden y reactivan cuentas de clientes y técnicos (D-027).
const ADMINISTRABLE = [ROLES.CLIENTE, ROLES.TECNICO]

// Qué pasa al suspender cada rol (D-041, D-049, D-052). Se muestra en la confirmación.
const EFECTOS_SUSPENSION = {
  [ROLES.CLIENTE]:
    'No va a poder iniciar sesión. Sus solicitudes pendientes y aceptadas se cancelan, y no se recuperan si la reactivás.',
  [ROLES.TECNICO]:
    'No va a poder iniciar sesión ni recibir solicitudes. Si tiene un trabajo aceptado, vuelve a quedar pendiente para que el cliente elija a otro técnico, y las solicitudes que tenía para revisar vuelven a sus clientes.',
}

function PestanaUsuarios() {
  const [role, setRole] = useState('')
  const [accountStatus, setAccountStatus] = useState('')
  const cargar = useCallback(() => getUsuarios({ role, accountStatus }), [role, accountStatus])
  const { data, loading, error, recargar } = useAsync(cargar)

  // { usuario, accion: 'suspender' | 'reactivar', conTrabajoEnCurso }
  const [pendiente, setPendiente] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')
  const [aviso, setAviso] = useState('')

  const pedir = (usuario, accion) => {
    setAviso('')
    setErrorAccion('')
    setPendiente({ usuario, accion, conTrabajoEnCurso: false })
  }
  const cerrar = () => {
    setPendiente(null)
    setErrorAccion('')
  }

  const confirmar = async () => {
    const { usuario, accion, conTrabajoEnCurso } = pendiente
    setEnviando(true)
    setErrorAccion('')
    try {
      if (accion === 'suspender') {
        await suspenderUsuario(usuario.id, { confirmarCancelacion: conTrabajoEnCurso })
        setAviso(MENSAJES.usuarioSuspendido(usuario.name))
      } else {
        await reactivarUsuario(usuario.id)
        setAviso(MENSAJES.usuarioReactivado(usuario.name))
      }
      cerrar()
      recargar()
    } catch (err) {
      // Tiene trabajos en curso: el backend pide confirmar que se cancelan (bloque 25). El diálogo cambia
      // para pedir esa segunda confirmación en vez de mostrar el error.
      if (accion === 'suspender' && !conTrabajoEnCurso && err.type === PROBLEMAS.ESTADO_INVALIDO) {
        setPendiente({ ...pendiente, conTrabajoEnCurso: true })
      } else {
        setErrorAccion(err.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-160">
        <Select
          label="Rol"
          name="role"
          placeholder="Todos los roles"
          options={Object.values(ROLES).map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />
        <Select
          label="Estado de la cuenta"
          name="accountStatus"
          placeholder="Todas"
          options={Object.entries(ESTADOS_CUENTA).map(([value, label]) => ({ value, label }))}
          value={accountStatus}
          onChange={(e) => setAccountStatus(e.target.value)}
        />
      </div>

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <CargaDatos loading={loading} error={error}>
        {data?.length === 0 ? (
          <EmptyState title="No hay usuarios con estos filtros" />
        ) : (
          <TablaUsuarios usuarios={data ?? []} onAccion={pedir} />
        )}
      </CargaDatos>

      <ConfirmDialog
        open={Boolean(pendiente)}
        loading={enviando}
        error={errorAccion}
        onConfirm={confirmar}
        onClose={cerrar}
        {...textosConfirmacion(pendiente)}
      />
    </>
  )
}

// Título, botón y texto del diálogo según la acción. Con trabajos en curso, la segunda confirmación avisa que
// se cancelan (D-026: cancelar un trabajo en curso es un caso excepcional).
function textosConfirmacion(pendiente) {
  if (!pendiente) return {}
  const { usuario, accion, conTrabajoEnCurso } = pendiente
  if (accion === 'reactivar') {
    return {
      title: `¿Reactivar a ${usuario.name}?`,
      confirmLabel: 'Sí, reactivar',
      children: (
        <p>
          Vuelve a poder iniciar sesión. Las solicitudes que se cancelaron al suspender la cuenta no se recuperan.
          {usuario.role === ROLES.TECNICO && ' Para recibir solicitudes también tiene que estar aprobado.'}
        </p>
      ),
    }
  }
  if (conTrabajoEnCurso) {
    return {
      title: `${usuario.name} tiene un trabajo en curso`,
      confirmLabel: 'Suspender y cancelar',
      variant: 'danger',
      children: (
        <p>
          Para suspender la cuenta hay que cancelar los trabajos que están en curso. Hacelo solo en un caso excepcional
          (por ejemplo, un problema de seguridad). ¿Querés suspenderla y cancelarlos?
        </p>
      ),
    }
  }
  return {
    title: `¿Suspender a ${usuario.name}?`,
    confirmLabel: 'Sí, suspender',
    variant: 'danger',
    children: <p>{EFECTOS_SUSPENSION[usuario.role]}</p>,
  }
}

function EstadoCuenta({ estado }) {
  return estado === 'SUSPENDED' ? (
    <Badge className="bg-danger-subtle" dotClassName="bg-danger">
      Suspendida
    </Badge>
  ) : (
    <Badge className="bg-success-subtle" dotClassName="bg-success">
      Activa
    </Badge>
  )
}

// Suspender en las cuentas activas y Reactivar en las suspendidas. Las cuentas de admin no tienen acción.
function AccionCuenta({ usuario, onAccion, className = '' }) {
  if (!ADMINISTRABLE.includes(usuario.role)) return null
  const suspendida = usuario.accountStatus === 'SUSPENDED'
  return (
    <Button
      type="button"
      variant={suspendida ? 'secondary' : 'danger'}
      onClick={() => onAccion(usuario, suspendida ? 'reactivar' : 'suspender')}
      className={`h-10 px-4 ${className}`}
    >
      {suspendida ? 'Reactivar' : 'Suspender'}
      <span className="sr-only"> a {usuario.name}</span>
    </Button>
  )
}

// Celular: una tarjeta por usuario. Escritorio: tabla.
function TablaUsuarios({ usuarios, onAccion }) {
  return (
    <>
      <p className="text-body-sm text-ink-muted" aria-live="polite">
        {usuarios.length === 1 ? '1 usuario' : `${usuarios.length} usuarios`}
      </p>
      <ul className="flex flex-col gap-3 lg:hidden">
        {usuarios.map((u) => (
          <li key={u.id} className="flex flex-col gap-1 rounded-xl border border-surface-200 bg-surface-100 p-4">
            <span className="flex items-start justify-between gap-2">
              <span className="text-body font-semibold text-ink">{u.name}</span>
              <EstadoCuenta estado={u.accountStatus} />
            </span>
            <span className="text-body-sm break-all text-ink-muted">{u.email}</span>
            <span className="text-body-sm text-ink-muted">
              {ROLE_LABELS[u.role]}
              {u.createdAt && ` · Desde el ${formatFechaCorta(u.createdAt)}`}
            </span>
            <AccionCuenta usuario={u} onAccion={onAccion} className="mt-2 w-full" />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-xl border border-surface-200 bg-surface-100 lg:block">
        <table className="w-full text-left">
          <thead className="bg-surface-50 text-caption text-ink-muted">
            <tr>
              <th scope="col" className="py-3 pr-2 pl-6">
                NOMBRE
              </th>
              <th scope="col" className="px-2 py-3">
                EMAIL
              </th>
              <th scope="col" className="px-2 py-3">
                ROL
              </th>
              <th scope="col" className="px-2 py-3">
                CUENTA
              </th>
              <th scope="col" className="px-2 py-3">
                ALTA
              </th>
              <th scope="col" className="py-3 pr-6 pl-2">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-200">
            {usuarios.map((u) => (
              <tr key={u.id}>
                <td className="py-4 pr-2 pl-6 text-body font-semibold text-ink">{u.name}</td>
                <td className="px-2 py-4 text-body-sm break-all text-ink">{u.email}</td>
                <td className="px-2 py-4 text-body-sm text-ink">{ROLE_LABELS[u.role]}</td>
                <td className="px-2 py-4">
                  <EstadoCuenta estado={u.accountStatus} />
                </td>
                <td className="px-2 py-4 text-body-sm text-ink-muted">
                  {u.createdAt ? formatFechaCorta(u.createdAt) : '—'}
                </td>
                <td className="py-4 pr-6 pl-2 text-right">
                  <AccionCuenta usuario={u} onAccion={onAccion} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// --- Solicitudes (contrato, bloques 19 y 21) ---

function PestanaSolicitudes() {
  const [status, setStatus] = useState('')
  const cargar = useCallback(() => getTodasLasSolicitudes({ status }), [status])
  const { data, loading, error, recargar } = useAsync(cargar)

  const [aCancelar, setACancelar] = useState(null)
  const [cancelando, setCancelando] = useState(false)
  const [errorCancelar, setErrorCancelar] = useState('')
  const [aviso, setAviso] = useState('')

  const cerrar = () => {
    setACancelar(null)
    setErrorCancelar('')
  }

  const confirmarCancelar = async () => {
    setCancelando(true)
    setErrorCancelar('')
    try {
      await cancelarSolicitud(aCancelar.id)
      cerrar()
      setAviso(MENSAJES.solicitudCancelada)
    } catch (err) {
      setErrorCancelar(err.message)
    } finally {
      setCancelando(false)
      // También si falló: puede que haya cambiado de estado mientras tanto.
      recargar()
    }
  }

  const solicitudes = [...(data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <>
      <Select
        label="Estado"
        name="status"
        placeholder="Todos los estados"
        options={Object.entries(ETIQUETAS_ESTADO).map(([value, label]) => ({ value, label }))}
        value={status}
        onChange={(e) => {
          setStatus(e.target.value)
          setAviso('')
        }}
        className="sm:max-w-80"
      />

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <CargaDatos loading={loading} error={error}>
        {solicitudes.length === 0 ? (
          <EmptyState title={status ? 'No hay solicitudes con este estado' : 'Todavía no hay solicitudes'} />
        ) : (
          <TablaSolicitudes solicitudes={solicitudes} onCancelar={setACancelar} />
        )}
      </CargaDatos>

      <ConfirmDialog
        open={Boolean(aCancelar)}
        title="¿Cancelar la orden?"
        confirmLabel="Sí, cancelar orden"
        variant="danger"
        loading={cancelando}
        error={errorCancelar}
        onConfirm={confirmarCancelar}
        onClose={cerrar}
      >
        {aCancelar && <TextoCancelacion solicitud={aCancelar} />}
      </ConfirmDialog>
    </>
  )
}

function TextoCancelacion({ solicitud }) {
  const servicio = getEspecialidadLabel(solicitud.category).toLowerCase()
  return (
    <>
      <p>
        Vas a cancelar la solicitud de {servicio} de {solicitud.clientName} en {solicitud.neighborhoodName}. El cliente
        {solicitud.technicianName ? ` y ${solicitud.technicianName} la van` : ' la va'} a ver cancelada. Esta acción no
        se puede deshacer.
      </p>
      {solicitud.status === ESTADOS_SOLICITUD.EN_CURSO && (
        <p className="font-semibold text-ink">
          El trabajo ya está en curso: cancelalo solo en un caso excepcional (por ejemplo, un problema de seguridad).
        </p>
      )}
    </>
  )
}

function BotonCancelar({ solicitud, onCancelar, className = '' }) {
  const puede = CANCELABLES.includes(solicitud.status)
  return (
    <Button
      type="button"
      variant="danger"
      disabled={!puede}
      onClick={() => onCancelar(solicitud)}
      className={`h-10 px-4 ${className}`}
    >
      Cancelar orden
      <span className="sr-only">
        {' '}
        de {solicitud.clientName}
        {!puede && ` (no disponible: la solicitud está ${ETIQUETAS_ESTADO[solicitud.status].toLowerCase()})`}
      </span>
    </Button>
  )
}

const nombreTecnico = (s) => s.technicianName ?? 'Sin asignar'

// Celular: una tarjeta por solicitud. Escritorio: tabla. El barrio es el único dato de ubicación (D-032).
function TablaSolicitudes({ solicitudes, onCancelar }) {
  return (
    <>
      <p className="text-body-sm text-ink-muted" aria-live="polite">
        {solicitudes.length === 1 ? '1 solicitud' : `${solicitudes.length} solicitudes`}
      </p>
      <ul className="flex flex-col gap-3 lg:hidden">
        {solicitudes.map((s) => (
          <li key={s.id} className="flex flex-col gap-2 rounded-xl border border-surface-200 bg-surface-100 p-4">
            <span className="flex items-start justify-between gap-2">
              <span className="text-body font-semibold text-ink">{getEspecialidadLabel(s.category)}</span>
              <EstadoBadge estado={s.status} />
            </span>
            <span className="text-body-sm break-words text-ink">{s.description}</span>
            <span className="text-body-sm text-ink-muted">
              {s.neighborhoodName} · Creada el {formatFechaCorta(s.createdAt)}
            </span>
            <span className="text-body-sm text-ink-muted">
              Cliente: {s.clientName} · Técnico: {nombreTecnico(s)}
            </span>
            <BotonCancelar solicitud={s} onCancelar={onCancelar} className="mt-1 w-full" />
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-surface-200 bg-surface-100 lg:block">
        <table className="w-full text-left">
          <thead className="bg-surface-50 text-caption text-ink-muted">
            <tr>
              <th scope="col" className="py-3 pr-2 pl-6">
                SERVICIO
              </th>
              <th scope="col" className="px-2 py-3">
                PROBLEMA
              </th>
              <th scope="col" className="px-2 py-3">
                CLIENTE
              </th>
              <th scope="col" className="px-2 py-3">
                TÉCNICO
              </th>
              <th scope="col" className="px-2 py-3">
                ESTADO
              </th>
              <th scope="col" className="py-3 pr-6 pl-2">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-200">
            {solicitudes.map((s) => (
              <tr key={s.id}>
                <td className="py-4 pr-2 pl-6 align-top text-body font-semibold text-ink">
                  {getEspecialidadLabel(s.category)}
                  <span className="block text-[0.8125rem] leading-5 font-normal text-ink-muted">
                    {s.neighborhoodName}
                  </span>
                </td>
                <td className="max-w-80 px-2 py-4 align-top text-body-sm text-ink">
                  <span className="line-clamp-2 break-words">{s.description}</span>
                  <span className="block text-[0.8125rem] leading-5 text-ink-muted">
                    Creada el {formatFechaCorta(s.createdAt)}
                  </span>
                </td>
                <td className="px-2 py-4 align-top text-body-sm text-ink">
                  {s.clientName}
                  <span className="block text-[0.8125rem] leading-5 break-all text-ink-muted">{s.clientEmail}</span>
                </td>
                <td className="px-2 py-4 align-top text-body-sm text-ink">{nombreTecnico(s)}</td>
                <td className="px-2 py-4 align-top">
                  <EstadoBadge estado={s.status} />
                </td>
                <td className="py-4 pr-6 pl-2 text-right align-top">
                  <BotonCancelar solicitud={s} onCancelar={onCancelar} className="whitespace-nowrap" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
