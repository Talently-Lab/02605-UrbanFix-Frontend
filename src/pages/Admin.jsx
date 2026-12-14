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
import Spinner from '../components/ui/Spinner.jsx'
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

const ESTADOS_CUENTA = { ACTIVE: 'Activo', SUSPENDED: 'Suspendido' }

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

// Solicitudes que cambian al suspender (D-041, D-052): las del técnico que están aceptadas o en curso, y las
// del cliente que están pendientes, aceptadas o en curso. Se buscan al abrir la confirmación para mostrarlas.
const ESTADOS_AFECTADOS = {
  [ROLES.TECNICO]: [ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO],
  [ROLES.CLIENTE]: CANCELABLES,
}

async function solicitudesAfectadas(usuario) {
  const todas = await getTodasLasSolicitudes()
  const esSuya = (s) => (usuario.role === ROLES.TECNICO ? s.technicianId : s.clientId) === usuario.id
  return todas.filter((s) => esSuya(s) && ESTADOS_AFECTADOS[usuario.role].includes(s.status))
}

function PestanaUsuarios() {
  const [role, setRole] = useState('')
  const [accountStatus, setAccountStatus] = useState('')
  const cargar = useCallback(() => getUsuarios({ role, accountStatus }), [role, accountStatus])
  const { data, loading, error, recargar } = useAsync(cargar)

  // { usuario, accion: 'suspender' | 'reactivar', afectadas: null (cargando) | [], enCursoSinDetalle }
  const [pendiente, setPendiente] = useState(null)
  const [entiendo, setEntiendo] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')
  const [aviso, setAviso] = useState('')

  const pedir = async (usuario, accion) => {
    setAviso('')
    setErrorAccion('')
    setEntiendo(false)
    if (accion === 'reactivar') {
      setPendiente({ usuario, accion, afectadas: [] })
      return
    }
    setPendiente({ usuario, accion, afectadas: null })
    try {
      const afectadas = await solicitudesAfectadas(usuario)
      setPendiente((actual) => (actual?.usuario.id === usuario.id ? { ...actual, afectadas } : actual))
    } catch {
      // Sin el detalle igual se puede suspender: si hay algo en curso, el backend lo avisa (409).
      setPendiente((actual) => (actual?.usuario.id === usuario.id ? { ...actual, afectadas: [] } : actual))
    }
  }
  const cerrar = () => {
    setPendiente(null)
    setErrorAccion('')
  }

  const enCurso = pendiente?.afectadas?.some((s) => s.status === ESTADOS_SOLICITUD.EN_CURSO) ?? false
  // Hay que confirmar la cancelación si se ve una solicitud en curso o si el backend avisó que hay una.
  const pideConfirmacion = enCurso || Boolean(pendiente?.enCursoSinDetalle)

  const confirmar = async () => {
    const { usuario, accion } = pendiente
    setEnviando(true)
    setErrorAccion('')
    try {
      if (accion === 'suspender') {
        await suspenderUsuario(usuario.id, { confirmarCancelacion: pideConfirmacion && entiendo })
        const cancelaTrabajo = pideConfirmacion && usuario.role === ROLES.TECNICO
        setAviso((cancelaTrabajo ? MENSAJES.usuarioSuspendidoConTrabajo : MENSAJES.usuarioSuspendido)(usuario.name))
      } else {
        await reactivarUsuario(usuario.id)
        setAviso(MENSAJES.usuarioReactivado(usuario.name))
      }
      cerrar()
      recargar()
    } catch (err) {
      // Apareció una solicitud en curso que no estaba en la lista (bloque 25, 409): se pide confirmar.
      if (accion === 'suspender' && !pideConfirmacion && err.type === PROBLEMAS.ESTADO_INVALIDO) {
        setPendiente({ ...pendiente, enCursoSinDetalle: true })
      } else {
        setErrorAccion(err.message)
      }
    } finally {
      setEnviando(false)
    }
  }

  const cargandoAfectadas = pendiente?.accion === 'suspender' && pendiente.afectadas === null

  return (
    <>
      <p className="text-body text-ink-muted">
        Aprobá cuentas de técnicos y administrá el acceso de clientes y técnicos.
      </p>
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
        title={
          pendiente && `¿${pendiente.accion === 'suspender' ? 'Suspender' : 'Reactivar'} a ${pendiente.usuario.name}?`
        }
        confirmLabel={pendiente && textoBoton(pendiente, pideConfirmacion)}
        variant={pendiente?.accion === 'suspender' ? 'danger' : 'primary'}
        loading={enviando}
        confirmDisabled={cargandoAfectadas || (pideConfirmacion && !entiendo)}
        error={errorAccion}
        onConfirm={confirmar}
        onClose={cerrar}
      >
        {pendiente?.accion === 'reactivar' && <TextoReactivar usuario={pendiente.usuario} />}
        {pendiente?.accion === 'suspender' &&
          (cargandoAfectadas ? (
            <span className="flex justify-center py-4 text-ink-muted">
              <Spinner label="Buscando sus solicitudes" />
            </span>
          ) : (
            <TextoSuspender
              usuario={pendiente.usuario}
              afectadas={pendiente.afectadas}
              enCursoSinDetalle={pendiente.enCursoSinDetalle}
              pideConfirmacion={pideConfirmacion}
              entiendo={entiendo}
              onEntiendo={setEntiendo}
            />
          ))}
      </ConfirmDialog>
    </>
  )
}

// Botones del Figma D3: "Suspender", "Suspender y cancelar el trabajo", "Suspender y cancelar 3 solicitudes".
function textoBoton({ usuario, accion, afectadas }, pideConfirmacion) {
  if (accion === 'reactivar') return 'Reactivar'
  if (usuario.role === ROLES.TECNICO) return pideConfirmacion ? 'Suspender y cancelar el trabajo' : 'Suspender'
  const cantidad = afectadas?.length ?? 0
  if (cantidad === 0) return 'Suspender'
  return cantidad === 1 ? 'Suspender y cancelar 1 solicitud' : `Suspender y cancelar ${cantidad} solicitudes`
}

// Textos del Figma D3 - Confirmaciones. Cambios: "hasta que lo/la reactives" pasa a "hasta que reactives la
// cuenta" (no sabemos el género), sin "le avisamos" ni "por correo" (la app no manda avisos) y sin el
// selector de motivo (el contrato no lo recibe).
function TextoSuspender({ usuario, afectadas, enCursoSinDetalle, pideConfirmacion, entiendo, onEntiendo }) {
  const esTecnico = usuario.role === ROLES.TECNICO
  return (
    <>
      <p>
        {esTecnico
          ? 'No va a poder ingresar ni recibir solicitudes hasta que reactives la cuenta.'
          : 'No va a poder ingresar ni crear solicitudes hasta que reactives la cuenta.'}
        {afectadas.length === 0 &&
          !enCursoSinDetalle &&
          (esTecnico
            ? ' No tiene trabajos activos. Si tenía solicitudes para revisar, vuelven a sus clientes para que elijan a otro técnico.'
            : ' No tiene solicitudes para cancelar.')}
      </p>

      {afectadas.length > 0 && (
        <>
          {!esTecnico && <p>Estas solicitudes se van a cancelar:</p>}
          <ul className="flex flex-col gap-2">
            {afectadas.map((s) => (
              <li key={s.id} className="flex flex-col gap-1 rounded-sm border border-surface-200 bg-surface-50 p-3">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {getEspecialidadLabel(s.category)} · {s.description}
                  </span>
                  <EstadoBadge estado={s.status} />
                </span>
                <span>{esTecnico ? `${s.clientName} → ${usuario.name}` : consecuenciaCliente(s)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {esTecnico && afectadas.some((s) => s.status === ESTADOS_SOLICITUD.ACEPTADA) && (
        <p>La solicitud vuelve a Pendiente sin técnico y el cliente va a poder elegir a otro.</p>
      )}
      {esTecnico && pideConfirmacion && (
        <p className="font-semibold text-ink">
          Este trabajo se va a cancelar. La solicitud pasa a Cancelada. No se puede deshacer.
        </p>
      )}
      {!esTecnico && enCursoSinDetalle && (
        <p className="font-semibold text-ink">Tiene una solicitud En curso que también se va a cancelar.</p>
      )}

      {pideConfirmacion && (
        <label className="flex cursor-pointer items-start gap-2.5 text-ink">
          <input
            type="checkbox"
            checked={entiendo}
            onChange={(e) => onEntiendo(e.target.checked)}
            className="mt-px h-4.5 w-4.5 shrink-0 cursor-pointer accent-danger"
          />
          {esTecnico
            ? 'Entiendo que la solicitud En curso se va a cancelar.'
            : 'Entiendo que también se cancela la solicitud En curso.'}
        </label>
      )}
    </>
  )
}

// Figma D3 (cliente): "Se cancela" o "Se cancela solo si lo confirmás". Sin "y le avisamos al técnico".
const consecuenciaCliente = (s) =>
  s.status === ESTADOS_SOLICITUD.EN_CURSO ? 'Se cancela solo si lo confirmás' : 'Se cancela'

function TextoReactivar({ usuario }) {
  return (
    <>
      <p>
        {usuario.role === ROLES.TECNICO
          ? 'Va a poder volver a ingresar y recibir solicitudes nuevas.'
          : 'Va a poder volver a ingresar y crear solicitudes.'}
      </p>
      <p>
        No se restaura nada anterior. Las solicitudes y ofertas que se cancelaron o liberaron al suspender la cuenta
        siguen así.
      </p>
    </>
  )
}

// Figma: estados "Activo" y "Suspendido" (componente Account-state).
function EstadoCuenta({ estado }) {
  return estado === 'SUSPENDED' ? (
    <Badge className="bg-danger-subtle" dotClassName="bg-danger">
      Suspendido
    </Badge>
  ) : (
    <Badge className="bg-success-subtle" dotClassName="bg-success">
      Activo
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
  const [errorAccion, setErrorAccion] = useState('')

  const cerrar = () => {
    setACancelar(null)
    setErrorCancelar('')
  }

  const confirmarCancelar = async () => {
    setCancelando(true)
    setErrorCancelar('')
    setErrorAccion('')
    setAviso('')
    try {
      await cancelarSolicitud(aCancelar.id)
      cerrar()
      setAviso(MENSAJES.solicitudCancelada)
    } catch (err) {
      // 409: cambió de estado mientras tanto. Reintentar no sirve: se cierra el diálogo y se explica arriba.
      if (err.status === 409) {
        cerrar()
        setErrorAccion(err.message)
      } else {
        setErrorCancelar(err.message)
      }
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
          setErrorAccion('')
        }}
        className="sm:max-w-80"
      />

      {errorAccion && <Alert variant="error">{errorAccion}</Alert>}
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
