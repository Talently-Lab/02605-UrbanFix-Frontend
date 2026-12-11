import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Alert from '../components/ui/Alert.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useValidacionInline } from '../hooks/useValidacionInline.js'
import { guardarCredenciales } from '../utils/credenciales.js'
import { validarLogin } from '../utils/validaciones.js'

// Figma A1 - Login (y su estado "cargando": "Ingresando…").
export default function Login() {
  const { login, avisoSesion } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname ?? '/panel'

  // Aviso que deja Registro cuando la cuenta se creó pero no pudo iniciar sesión sola.
  const aviso = location.state?.aviso
  const [values, setValues] = useState({ email: location.state?.email ?? '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { alSalir, alCambiar } = useValidacionInline(validarLogin, values, setErrors)

  const handleChange = (e) => {
    const siguientes = { ...values, [e.target.name]: e.target.value }
    setValues(siguientes)
    alCambiar(e.target.name, siguientes)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    const validation = validarLogin(values)
    setErrors(validation)
    if (Object.keys(validation).length > 0) return

    setSubmitting(true)
    try {
      const user = await login(values.email, values.password)
      guardarCredenciales({ email: values.email, password: values.password, name: user.name })
      // Si es un técnico sin aprobar, ProtectedRoute lo redirige a /cuenta-en-revision.
      navigate(from, { replace: true })
    } catch (err) {
      setFormError(err.message)
      // Errores de validación de la API: los campos se llaman igual que en el formulario (email, password).
      setErrors(err.fieldErrors ?? {})
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4.5">
      <h1 className="text-h3 text-ink">Ingresá a tu cuenta</h1>

      <form onSubmit={handleSubmit} onBlur={alSalir} noValidate className="flex flex-col gap-4.5">
        {/* Error del envío; si no hay, el motivo por el que se cerró la sesión (cuenta suspendida) o el aviso
            que dejó otra pantalla. */}
        {formError ? (
          <Alert variant="error">{formError}</Alert>
        ) : avisoSesion ? (
          <Alert variant="error">
            {/* Componente "Cuenta suspendida" del Figma: título en negrita y el mensaje. */}
            <strong className="block font-semibold">Cuenta suspendida</strong>
            {avisoSesion}
          </Alert>
        ) : (
          aviso && <Alert variant="success">{aviso}</Alert>
        )}
        <Input
          label="Correo electrónico"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nombre@email.com"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <Input
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <Button type="submit" className="w-full" loading={submitting}>
          {submitting ? 'Ingresando…' : 'Iniciar sesión'}
        </Button>
      </form>

      <p className="flex flex-wrap justify-center gap-1.5 text-body text-ink-muted">
        ¿Todavía no tenés cuenta?
        <Link to="/registro" className="text-input font-semibold text-ink underline hover:text-primary">
          Creá tu cuenta
        </Link>
      </p>
    </div>
  )
}
