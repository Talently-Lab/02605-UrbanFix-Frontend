import { useState } from 'react'
import Alert from '../components/ui/Alert.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import ChipsSeleccion from '../components/ui/ChipsSeleccion.jsx'
import Input from '../components/ui/Input.jsx'
import { MENSAJES } from '../constants/mensajes.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useValidacionInline } from '../hooks/useValidacionInline.js'
import { ESTADOS_TECNICO, getApprovalStatus, ROLE_LABELS, ROLES } from '../router/roles.js'
import { telefonoInternacional, telefonoNacional, TIPOS_TELEFONO, tipoDeTelefono } from '../utils/formato.js'
import { validarPerfil } from '../utils/validaciones.js'

const APROBACION = {
  [ESTADOS_TECNICO.APROBADO]: { label: 'Aprobado', fondo: 'bg-success-subtle', punto: 'bg-success' },
  [ESTADOS_TECNICO.PENDIENTE]: { label: 'En revisión', fondo: 'bg-warning-subtle', punto: 'bg-warning' },
  [ESTADOS_TECNICO.RECHAZADO]: { label: 'Rechazado', fondo: 'bg-danger-subtle', punto: 'bg-danger' },
}

const valoresDe = (user) => ({
  name: user.name,
  phone: user.phone ? telefonoNacional(user.phone) : '',
  phoneType: tipoDeTelefono(user.phone ?? ''),
})

// Mi perfil (contrato, bloque 5B, D-040). Todos editan su nombre; solo el cliente edita su teléfono.
// El email no se puede cambiar. Se envían solo los campos que cambiaron: el backend rechaza un pedido vacío
// o con campos que el rol no puede editar.
// PROVISORIO: no hay Figma de esta pantalla; sigue el estilo de los formularios.
export default function Perfil() {
  const { user, actualizarPerfil } = useAuth()
  const editaTelefono = user.role === ROLES.CLIENTE
  const validar = (v) => validarPerfil(v, { editaTelefono })

  const [values, setValues] = useState(() => valoresDe(user))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [aviso, setAviso] = useState('')
  const [guardando, setGuardando] = useState(false)
  const { alSalir, alCambiar } = useValidacionInline(validar, values, setErrors)

  // Solo lo que cambió respecto de lo guardado.
  const cambios = {}
  if (values.name.trim() !== user.name) cambios.name = values.name.trim()
  if (editaTelefono) {
    const telefono = telefonoInternacional(values.phone, values.phoneType)
    if (telefono !== user.phone) cambios.phone = telefono
  }
  const hayCambios = Object.keys(cambios).length > 0

  const handleChange = (e) => {
    const siguientes = { ...values, [e.target.name]: e.target.value }
    setValues(siguientes)
    setAviso('')
    alCambiar(e.target.name, siguientes)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    const validation = validar(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0 || !hayCambios) return

    setGuardando(true)
    try {
      const actualizado = await actualizarPerfil(cambios)
      setValues(valoresDe(actualizado))
      setAviso(MENSAJES.perfilActualizado)
    } catch (err) {
      setFormError(err.message)
      setErrors(err.fieldErrors ?? {})
    } finally {
      setGuardando(false)
    }
  }

  const aprobacion = APROBACION[getApprovalStatus(user)]
  const esFijo = values.phoneType === 'LANDLINE'

  return (
    <div className="mx-auto flex max-w-160 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <div className="flex flex-col gap-2">
        <h1 className="text-h4 text-ink lg:text-h3">Mi perfil</h1>
        <p className="text-body text-ink-muted">
          {editaTelefono ? 'Podés cambiar tu nombre y tu teléfono.' : 'Podés cambiar tu nombre.'}
        </p>
      </div>

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <form
        onSubmit={handleSubmit}
        onBlur={alSalir}
        noValidate
        className="flex flex-col gap-5 rounded-xl border border-surface-200 bg-surface-100 p-5 lg:p-8"
      >
        {formError && <Alert variant="error">{formError}</Alert>}

        <Input
          label="Nombre y apellido"
          name="name"
          autoComplete="name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />

        {editaTelefono && (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1.5 text-label font-semibold text-ink">Teléfono</legend>
            <ChipsSeleccion
              name="phoneType"
              options={TIPOS_TELEFONO}
              value={values.phoneType}
              onChange={handleChange}
            />
            <Input
              label={<span className="sr-only">Número de teléfono</span>}
              name="phone"
              type="tel"
              autoComplete="tel-national"
              placeholder={esFijo ? 'Ej.: 11 4321 6543' : 'Ej.: 11 6400 4700'}
              hint={esFijo ? 'Código de área sin el 0.' : 'Código de área sin el 0 y número sin el 15.'}
              value={values.phone}
              onChange={handleChange}
              error={errors.phone}
            />
          </fieldset>
        )}

        <dl className="flex flex-col gap-4 border-t border-surface-200 pt-5">
          <Dato etiqueta="Correo electrónico" ayuda="No se puede cambiar.">
            <span className="break-all">{user.email}</span>
          </Dato>
          <Dato etiqueta="Tipo de cuenta">{ROLE_LABELS[user.role]}</Dato>
          {user.role === ROLES.TECNICO && (
            <>
              <Dato etiqueta="Teléfono" ayuda="El teléfono del técnico no se puede cambiar por ahora.">
                {user.phone}
              </Dato>
              {aprobacion && (
                <Dato etiqueta="Aprobación">
                  <Badge className={aprobacion.fondo} dotClassName={aprobacion.punto}>
                    {aprobacion.label}
                  </Badge>
                </Dato>
              )}
            </>
          )}
        </dl>

        <Button type="submit" loading={guardando} disabled={!hayCambios} className="sm:self-start">
          Guardar cambios
        </Button>
      </form>
    </div>
  )
}

function Dato({ etiqueta, ayuda, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-ink-muted">{etiqueta.toUpperCase()}</dt>
      <dd className="text-body text-ink">{children}</dd>
      {ayuda && <dd className="text-[0.8125rem] leading-5 text-ink-muted">{ayuda}</dd>}
    </div>
  )
}
