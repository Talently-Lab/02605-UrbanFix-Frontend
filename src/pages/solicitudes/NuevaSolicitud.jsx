import { ArrowRight, ChevronLeft, Lock } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import PasosSolicitud from '../../components/solicitudes/PasosSolicitud.jsx'
import TecnicoCard from '../../components/solicitudes/TecnicoCard.jsx'
import Alert from '../../components/ui/Alert.jsx'
import Button from '../../components/ui/Button.jsx'
import ButtonLink from '../../components/ui/ButtonLink.jsx'
import ChipsSeleccion from '../../components/ui/ChipsSeleccion.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Input from '../../components/ui/Input.jsx'
import Select from '../../components/ui/Select.jsx'
import Textarea from '../../components/ui/Textarea.jsx'
import { DESCRIPCION_SERVICIO, ESPECIALIDADES, getEspecialidadLabel } from '../../constants/especialidades.js'
import { MENSAJES } from '../../constants/mensajes.js'
import { getHorarioLabel, HORARIOS } from '../../constants/solicitudes.js'
import { useAsync } from '../../hooks/useAsync.js'
import { useValidacionInline } from '../../hooks/useValidacionInline.js'
import { PROBLEMAS } from '../../services/apiError.js'
import { getBarrios } from '../../services/catalogosService.js'
import { buscarTecnicos, crearSolicitud } from '../../services/solicitudesService.js'
import { validarSolicitud } from '../../utils/validaciones.js'

// Índices del indicador de pasos. "Servicio" se elige en la misma pantalla que "Detalles", y "Confirmar"
// todavía no tiene pantalla en el Figma: al enviar se pasa a "Mis solicitudes" (Figma C4).
const PASO_DETALLES = 1
const PASO_TECNICO = 2

const CAMPOS_DETALLES = [
  'category',
  'description',
  'neighborhoodId',
  'street',
  'streetNumber',
  'floor',
  'apartment',
  'directions',
  'preferredTime',
]

const valoresIniciales = (categoria) => ({
  category: ESPECIALIDADES.some((e) => e.value === categoria) ? categoria : '',
  description: '',
  neighborhoodId: '',
  street: '',
  streetNumber: '',
  floor: '',
  apartment: '',
  directions: '',
  preferredTime: 'ANY',
})

// Body de POST /solicitudes (contrato, bloque 9A). Piso, depto e indicaciones se omiten si están vacíos.
function armarSolicitud(values, technicianId) {
  const opcionales = Object.fromEntries(
    ['floor', 'apartment', 'directions'].map((campo) => [campo, values[campo].trim()]).filter(([, valor]) => valor),
  )
  return {
    category: values.category,
    neighborhoodId: values.neighborhoodId,
    street: values.street.trim(),
    streetNumber: values.streetNumber.trim(),
    ...opcionales,
    description: values.description.trim(),
    preferredTime: values.preferredTime,
    technicianId,
  }
}

// "Av. Corrientes 1234, 3° B · Balvanera"
function formatDireccion({ street, streetNumber, floor, apartment }, barrio) {
  const piso = floor.trim()
  const calle = [street.trim(), streetNumber.trim()].filter(Boolean).join(' ')
  const unidad = [/^\d+$/.test(piso) ? `${piso}°` : piso, apartment.trim()].filter(Boolean).join(' ')
  return [[calle, unidad].filter(Boolean).join(', '), barrio].filter(Boolean).join(' · ')
}

const Opcional = ({ children }) => (
  <>
    {children} <span className="font-normal text-ink-muted">(opcional)</span>
  </>
)

// Figma C2 - Crear solicitud y C3 - Elegir técnico, con sus versiones mobile.
export default function NuevaSolicitud() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { data: barrios, loading: cargandoBarrios } = useAsync(getBarrios)

  const [paso, setPaso] = useState(PASO_DETALLES)
  const [values, setValues] = useState(() => valoresIniciales(searchParams.get('categoria')))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [tecnicos, setTecnicos] = useState([])
  const [tecnicoId, setTecnicoId] = useState('')
  const [cargando, setCargando] = useState(false)

  const barrio = barrios?.find((b) => b.id === values.neighborhoodId)?.name ?? ''
  const servicio = values.category ? getEspecialidadLabel(values.category) : ''
  const tecnicoElegido = tecnicos.find((t) => t.id === tecnicoId)

  const { alSalir, alCambiar } = useValidacionInline(validarSolicitud, values, setErrors)

  const handleChange = (e) => {
    const siguientes = { ...values, [e.target.name]: e.target.value }
    setValues(siguientes)
    alCambiar(e.target.name, siguientes)
  }

  const irAlPaso = (nuevo) => {
    setPaso(nuevo)
    setFormError('')
    window.scrollTo(0, 0)
  }

  const cargarTecnicos = async () => {
    const encontrados = await buscarTecnicos({ category: values.category, neighborhoodId: values.neighborhoodId })
    setTecnicos(encontrados)
    // Si el elegido ya no está en la lista, se deselecciona.
    if (!encontrados.some((t) => t.id === tecnicoId)) setTecnicoId('')
  }

  const handleContinuar = async (e) => {
    e.preventDefault()
    setFormError('')
    const validation = validarSolicitud(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setCargando(true)
    try {
      await cargarTecnicos()
      irAlPaso(PASO_TECNICO)
    } catch (err) {
      setFormError(err.message)
    } finally {
      setCargando(false)
    }
  }

  const handleEnviar = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!tecnicoElegido) {
      setErrors({ technicianId: MENSAJES.tecnicoObligatorio })
      return
    }

    setCargando(true)
    try {
      await crearSolicitud(armarSolicitud(values, tecnicoElegido.id))
      navigate('/solicitudes', { state: { aviso: MENSAJES.solicitudCreada } })
    } catch (err) {
      const fieldErrors = err.fieldErrors ?? {}
      if (Object.keys(fieldErrors).some((campo) => CAMPOS_DETALLES.includes(campo))) {
        // Un dato de los detalles no pasó la validación del backend: se vuelve a corregirlo.
        setErrors(fieldErrors)
        irAlPaso(PASO_DETALLES)
        setFormError(err.message)
      } else {
        setFormError(err.message)
        // El técnico dejó de estar disponible: se actualiza la lista para elegir otro.
        if (err.type === PROBLEMAS.TECNICO_NO_DISPONIBLE) await cargarTecnicos().catch(() => {})
      }
    } finally {
      setCargando(false)
    }
  }

  // Botón "atrás" del encabezado mobile.
  const handleAtras = () => {
    if (paso === PASO_TECNICO) irAlPaso(PASO_DETALLES)
    else if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/panel')
  }

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-surface-200 bg-surface-100 px-2 lg:hidden">
        <button
          type="button"
          onClick={handleAtras}
          aria-label="Volver"
          className="flex h-11 w-11 items-center justify-center rounded-full text-ink focus-visible:outline-2 focus-visible:outline-primary"
        >
          <ChevronLeft className="h-5.5 w-5.5" aria-hidden="true" />
        </button>
        <p className="text-[1.1875rem] leading-7 font-semibold text-ink">Crear solicitud</p>
      </header>

      <div className="flex max-w-280 flex-col gap-10 px-4 pt-6 pb-28 lg:gap-6 lg:px-10 lg:pt-4 lg:pb-14">
        {paso === PASO_DETALLES && (
          <Link
            to="/panel"
            className="hidden h-11 items-center gap-1.5 self-start text-body font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary lg:flex"
          >
            <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
            Volver al inicio
          </Link>
        )}

        <PasosSolicitud actual={paso} />

        {paso === PASO_DETALLES ? (
          <PasoDetalles
            values={values}
            errors={errors}
            formError={formError}
            barrios={barrios ?? []}
            cargandoBarrios={cargandoBarrios}
            cargando={cargando}
            onChange={handleChange}
            onBlur={alSalir}
            onSubmit={handleContinuar}
            resumen={<Resumen values={values} servicio={servicio} barrio={barrio} paso={paso} />}
          />
        ) : (
          <PasoTecnico
            values={values}
            servicio={servicio}
            barrio={barrio}
            tecnicos={tecnicos}
            tecnicoId={tecnicoId}
            error={errors.technicianId}
            formError={formError}
            cargando={cargando}
            onElegir={(e) => {
              setTecnicoId(e.target.value)
              setErrors({})
            }}
            onVolver={() => irAlPaso(PASO_DETALLES)}
            onSubmit={handleEnviar}
            resumen={<Resumen values={values} servicio={servicio} barrio={barrio} paso={paso} />}
          />
        )}
      </div>
    </>
  )
}

// Barra de botones: fija abajo en celular, al pie del contenido en escritorio.
function BarraAcciones({ className = '', children }) {
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-20 flex gap-3 border-t border-surface-200 bg-surface-100 px-4 py-3 lg:static lg:z-auto lg:justify-between lg:bg-transparent lg:px-0 lg:pb-0 ${className}`}
    >
      {children}
    </div>
  )
}

function Encabezado({ titulo, children }) {
  return (
    <div className="flex max-w-170 flex-col gap-2">
      <h1 className="text-h4 text-ink lg:text-h3">{titulo}</h1>
      <p className="text-body text-ink-muted">{children}</p>
    </div>
  )
}

function PasoDetalles({
  values,
  errors,
  formError,
  barrios,
  cargandoBarrios,
  cargando,
  onChange,
  onBlur,
  onSubmit,
  resumen,
}) {
  const opcionesBarrio = barrios.map((b) => ({ value: b.id, label: b.name }))
  const etiqueta = 'text-label font-semibold text-ink lg:text-body'

  return (
    <>
      <Encabezado titulo="Contanos qué pasa">
        Cuanto más claro lo describas, más fácil le va a ser al técnico revisar tu solicitud.
      </Encabezado>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_19.9375rem]">
        <form
          onSubmit={onSubmit}
          onBlur={onBlur}
          noValidate
          className="flex flex-col gap-10 lg:gap-6 lg:rounded-xl lg:border lg:border-surface-200 lg:bg-surface-100 lg:p-8"
        >
          {formError && <Alert variant="error">{formError}</Alert>}

          <fieldset className="flex flex-col gap-3">
            <legend className={`mb-3 ${etiqueta}`}>Servicio</legend>
            <ChipsSeleccion
              name="category"
              options={ESPECIALIDADES}
              value={values.category}
              onChange={onChange}
              className="[&>label]:flex-1 [&>label]:basis-[calc(50%-0.25rem)] lg:[&>label]:flex-none lg:[&>label]:basis-auto"
            />
            {errors.category ? (
              <p className="text-body-sm text-danger">{errors.category}</p>
            ) : (
              values.category && (
                <p className="mt-1 text-body-sm text-ink-muted">{DESCRIPCION_SERVICIO[values.category]}</p>
              )
            )}
          </fieldset>

          <Textarea
            label="¿Qué necesitás reparar?"
            name="description"
            rows={5}
            value={values.description}
            onChange={onChange}
            error={errors.description}
            hint="Contá desde cuándo pasa y qué probaste (entre 20 y 500 caracteres). No incluyas teléfono ni datos de pago."
            placeholder="Por ejemplo: salta la térmica cada vez que enciendo el horno."
          />

          <section className="flex flex-col gap-4 lg:gap-6">
            <h2 className={etiqueta}>¿Dónde es el trabajo?</h2>
            <Select
              label="Barrio"
              name="neighborhoodId"
              options={opcionesBarrio}
              placeholder={cargandoBarrios ? 'Cargando barrios…' : 'Elegí tu barrio'}
              disabled={cargandoBarrios}
              value={values.neighborhoodId}
              onChange={onChange}
              error={errors.neighborhoodId}
              alto="h-12"
              className="lg:max-w-80"
            />
            <div className="grid gap-4 lg:grid-cols-[2.17fr_1fr] lg:gap-5">
              <Input
                label="Calle"
                name="street"
                value={values.street}
                onChange={onChange}
                error={errors.street}
                autoComplete="address-line1"
                placeholder="Av. Corrientes"
                alto="h-12"
              />
              <Input
                label="Número"
                name="streetNumber"
                value={values.streetNumber}
                onChange={onChange}
                error={errors.streetNumber}
                hint="Si no tiene altura, escribí S/N."
                placeholder="1234"
                alto="h-12"
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-[1fr_1fr_2fr] lg:gap-5">
              <Input
                label={<Opcional>Piso</Opcional>}
                name="floor"
                value={values.floor}
                onChange={onChange}
                error={errors.floor}
                placeholder="3"
                alto="h-12"
              />
              <Input
                label={<Opcional>Depto.</Opcional>}
                name="apartment"
                value={values.apartment}
                onChange={onChange}
                error={errors.apartment}
                placeholder="B"
                alto="h-12"
              />
              <Input
                label={<Opcional>Indicaciones para llegar</Opcional>}
                name="directions"
                value={values.directions}
                onChange={onChange}
                error={errors.directions}
                placeholder="Entre Callao y Riobamba. El timbre no funciona."
                alto="h-12"
              />
            </div>
            <p className="flex gap-1.5 text-[0.8125rem] leading-5 text-ink-muted">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              La calle, el número, el piso, el departamento y las indicaciones solo los ve el técnico que acepte tu
              solicitud. Antes, los técnicos ven únicamente el barrio.
            </p>
          </section>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-body font-semibold text-ink">
              Horario preferido <span className="font-normal text-ink-muted">(opcional)</span>
            </legend>
            <p className="text-body-sm text-ink-muted">Es solo una preferencia para orientar al técnico.</p>
            <ChipsSeleccion name="preferredTime" options={HORARIOS} value={values.preferredTime} onChange={onChange} />
          </fieldset>

          <div className="flex flex-col gap-4 rounded-xl bg-surface-200 p-4 lg:hidden">
            <p className="text-body text-ink">
              Elegís al técnico y le enviamos tu solicitud. Tiene 24 horas para responder; si no responde o la rechaza,
              podés elegir a otro. El pago se acuerda con el técnico.
            </p>
          </div>

          <BarraAcciones className="lg:pt-6">
            <ButtonLink to="/panel" variant="secondary" className="w-31 shrink-0 lg:w-auto">
              Cancelar
            </ButtonLink>
            <Button type="submit" size="cta" loading={cargando} className="flex-1 lg:flex-none">
              <span className="lg:hidden">Continuar</span>
              <span className="hidden lg:inline">Continuar y elegir técnico</span>
              <ArrowRight className="hidden h-4.5 w-4.5 lg:block" aria-hidden="true" />
            </Button>
          </BarraAcciones>
        </form>

        {resumen}
      </div>
    </>
  )
}

function PasoTecnico({
  values,
  servicio,
  barrio,
  tecnicos,
  tecnicoId,
  error,
  formError,
  cargando,
  onElegir,
  onVolver,
  onSubmit,
  resumen,
}) {
  const sinTecnicos = tecnicos.length === 0

  return (
    <>
      <Encabezado titulo="Elegí un técnico">
        Estos técnicos atienden {servicio} en {barrio}. Tu solicitud se envía solo a quien elijas, que decide si la
        acepta. Solo aparecen técnicos disponibles: no se muestran los que tienen un trabajo activo ni los que ya la
        rechazaron.
      </Encabezado>

      {/* Celular: el resumen de la solicitud va arriba de las tarjetas, compacto. */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-200 bg-surface-50 px-5 py-4 lg:hidden">
        <p className="text-caption text-ink-muted">TU SOLICITUD</p>
        <div>
          <p className="text-h5 text-primary">{servicio}</p>
          <p className="text-body font-semibold text-ink">{values.description.trim()}</p>
          <p className="text-body-sm text-ink-muted">{formatDireccion(values, barrio)}</p>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_19.9375rem]">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:pb-4">
          {formError && <Alert variant="error">{formError}</Alert>}

          {sinTecnicos ? (
            <EmptyState
              title={MENSAJES.sinTecnicos(servicio, barrio)}
              description="Probá con un barrio cercano o volvé a intentar más tarde."
            />
          ) : (
            <fieldset className="flex flex-col gap-3" aria-describedby={error ? 'technicianId-error' : undefined}>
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
              {error && (
                <p id="technicianId-error" className="text-body-sm text-danger">
                  {error}
                </p>
              )}
            </fieldset>
          )}

          <p className="text-[0.8125rem] leading-5 text-ink-muted lg:hidden">
            El técnico tiene 24 horas para responder. Si la rechaza o no responde, tu solicitud vuelve a estar
            disponible y podés elegir a otro.
          </p>

          <BarraAcciones className="lg:border-t-0 lg:pt-2">
            <Button type="button" variant="secondary" onClick={onVolver} className="w-31 shrink-0 lg:w-auto">
              <ChevronLeft className="hidden h-4.5 w-4.5 lg:block" aria-hidden="true" />
              <span className="lg:hidden">Volver</span>
              <span className="hidden lg:inline">Volver a los detalles</span>
            </Button>
            <Button type="submit" loading={cargando} disabled={sinTecnicos} className="flex-1 lg:flex-none">
              Enviar solicitud
            </Button>
          </BarraAcciones>
        </form>

        {resumen}
      </div>
    </>
  )
}

// Columna derecha en escritorio: "Tu solicitud" con lo cargado hasta ahora y qué pasa después.
function Resumen({ values, servicio, barrio, paso }) {
  const direccion = formatDireccion(values, barrio)
  const datos = [
    { etiqueta: 'SERVICIO', valor: servicio },
    { etiqueta: paso === PASO_TECNICO ? 'PROBLEMA' : 'DESCRIPCIÓN', valor: values.description.trim() },
    { etiqueta: 'DIRECCIÓN', valor: direccion },
    { etiqueta: 'HORARIO', valor: getHorarioLabel(values.preferredTime) },
  ]

  return (
    <aside className="hidden flex-col gap-4 lg:flex">
      <section className="flex flex-col gap-4 rounded-xl border border-surface-200 bg-surface-100 p-6">
        <h2 className="text-h5 text-ink">Tu solicitud</h2>
        <dl className="flex flex-col gap-3">
          {datos.map(({ etiqueta, valor }) => (
            <div key={etiqueta} className="flex flex-col gap-0.5">
              <dt className="text-caption text-ink-muted">{etiqueta}</dt>
              <dd className={`text-body break-words ${valor ? 'text-ink' : 'text-ink-muted'}`}>
                {valor || 'Todavía sin completar'}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="flex flex-col gap-2 rounded-xl bg-surface-50 p-5">
        {paso === PASO_TECNICO ? (
          <>
            <h2 className="text-body font-semibold text-ink">Antes de enviar</h2>
            <p className="text-body text-ink">
              El técnico tiene 24 horas para responder. Si la rechaza o no responde, tu solicitud vuelve a estar
              disponible y podés elegir a otro.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-body font-semibold text-ink">Qué pasa después</h2>
            <p className="text-body text-ink">
              Elegís al técnico y le enviamos tu solicitud. Tiene 24 horas para aceptarla o rechazarla; si no responde o
              la rechaza, podés elegir a otro. El pago se acuerda directamente con el técnico.
            </p>
          </>
        )}
      </section>
    </aside>
  )
}
