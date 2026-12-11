import { useState } from 'react'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import ChipsSeleccion from '../components/ui/ChipsSeleccion.jsx'
import Input from '../components/ui/Input.jsx'
import { MENSAJES } from '../constants/mensajes.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useValidacionInline } from '../hooks/useValidacionInline.js'
import { ROLE_LABELS, ROLES } from '../router/roles.js'
import { telefonoInternacional, telefonoNacional, TIPOS_TELEFONO, tipoDeTelefono } from '../utils/formato.js'
import { validarPerfil } from '../utils/validaciones.js'

const valoresDe = (user) => ({
  name: user.name,
  phone: user.phone ? telefonoNacional(user.phone) : '',
  phoneType: tipoDeTelefono(user.phone ?? ''),
})

// Mi perfil (contrato, bloque 5B, D-040). Todos editan su nombre; solo el cliente edita su teléfono.
// El email no se puede cambiar. Se envían solo los campos que cambiaron: el backend rechaza un pedido vacío
// o con campos que el rol no puede editar.
// Figma P1 - Perfil Cliente y P2 - Perfil Técnico. Las especialidades y los barrios del técnico (P2) no se
// muestran porque GET /usuarios/me no los trae.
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

  const descartar = () => {
    setValues(valoresDe(user))
    setErrors({})
    setFormError('')
  }

  const esTecnico = user.role === ROLES.TECNICO

  return (
    <div className="mx-auto flex max-w-160 flex-col gap-6 px-4 pt-2 pb-8 lg:px-10 lg:pt-4 lg:pb-14">
      <h1 className="text-h4 text-ink lg:text-h3">Mi perfil</h1>

      {aviso && <Alert variant="success">{aviso}</Alert>}

      <form
        onSubmit={handleSubmit}
        onBlur={alSalir}
        noValidate
        className="flex flex-col gap-5 rounded-xl border border-surface-200 bg-surface-100 p-5 lg:p-8"
      >
        <h2 className="text-h5 text-ink">Datos que podés cambiar</h2>
        {formError && <Alert variant="error">{formError}</Alert>}

        <Input
          label="Nombre y apellido"
          name="name"
          autoComplete="name"
          // Figma P1 y P2 dicen "lo ven los técnicos" en los dos perfiles; al técnico lo ven los clientes.
          hint={`Es el nombre que ven ${esTecnico ? 'los clientes' : 'los técnicos'} y el equipo de UrbanFix.`}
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
              placeholder="11 5555 0101"
              hint="Obligatorio. Solo lo ve el técnico que acepta tu solicitud, mientras esté Aceptada o En curso."
              value={values.phone}
              onChange={handleChange}
              error={errors.phone}
            />
          </fieldset>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button type="button" variant="secondary" onClick={descartar} disabled={!hayCambios || guardando}>
            Descartar
          </Button>
          <Button type="submit" loading={guardando} disabled={!hayCambios}>
            Guardar cambios
          </Button>
        </div>
      </form>

      <section className="flex flex-col gap-4 rounded-xl border border-surface-200 bg-surface-100 p-5 lg:p-8">
        <h2 className="text-h5 text-ink">Datos que no se pueden cambiar</h2>
        <dl className="flex flex-col gap-4">
          {esTecnico && <Dato etiqueta="Teléfono">{user.phone}</Dato>}
          <Dato etiqueta="Correo electrónico">
            <span className="break-all">{user.email}</span>
          </Dato>
          {!esTecnico && <Dato etiqueta="Tipo de cuenta">{ROLE_LABELS[user.role]}</Dato>}
        </dl>
        <p className="text-[0.8125rem] leading-5 text-ink-muted">
          {esTecnico
            ? 'Tu teléfono lo ve el cliente solo cuando aceptás su solicitud. Si algún dato está mal, escribinos desde Ayuda.'
            : 'Para cambiar el correo, escribinos desde Ayuda.'}
        </p>
      </section>
    </div>
  )
}

function Dato({ etiqueta, children }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-ink-muted">{etiqueta.toUpperCase()}</dt>
      <dd className="text-body text-ink">{children}</dd>
    </div>
  )
}
