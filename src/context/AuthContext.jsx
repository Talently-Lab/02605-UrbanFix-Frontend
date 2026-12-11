import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { MENSAJES } from '../constants/mensajes.js'
import { ROLES } from '../router/roles.js'
import { ApiError, PROBLEMAS } from '../services/apiError.js'
import {
  actualizarPerfil as actualizarPerfilRequest,
  getMe,
  login as loginRequest,
  register as registerRequest,
} from '../services/authService.js'
import { EVENTO_CUENTA_SUSPENDIDA } from '../services/sesion.js'
import { clearToken, getToken, saveToken } from '../services/tokenStorage.js'
import { normalizarEmail, telefonoInternacional } from '../utils/formato.js'

const AuthContext = createContext(null)

// Arma el body de POST /auth/register según el rol (contrato, bloques 2 y 3).
// El teléfono es obligatorio para los dos roles.
function armarRegistro({ role, name, email, password, phone, phoneType, specialties, licenses, neighborhoods }) {
  const comunes = {
    name: name.trim(),
    email: normalizarEmail(email),
    password,
    role,
    phone: telefonoInternacional(phone, phoneType),
  }
  if (role === ROLES.CLIENTE) return comunes
  if (role === ROLES.TECNICO) {
    return {
      ...comunes,
      // La matrícula se omite si no se cargó: el backend rechaza null.
      specialties: specialties.map((category) => {
        const licenseNumber = licenses[category]?.trim()
        return licenseNumber ? { category, licenseNumber } : { category }
      }),
      // El selector ya guarda los ids del catálogo de GET /barrios.
      neighborhoodIds: neighborhoods,
    }
  }
  // El Admin no se registra: lo crea el sistema (definición 1A).
  throw new ApiError({ type: PROBLEMAS.VALIDACION, status: 400, detail: MENSAJES.rolInvalido })
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null)
  const [user, setUser] = useState(null)
  // Si hay un token guardado, arrancamos cargando hasta saber de quién es.
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  // true si no se pudo recuperar la sesión por un problema de conexión o del servidor.
  const [sessionError, setSessionError] = useState(false)
  // Motivo por el que se cerró la sesión sin que la persona la cerrara (por ejemplo, cuenta suspendida).
  // Lo muestra el login.
  const [avisoSesion, setAvisoSesion] = useState('')

  // Pide el usuario dueño del token guardado (GET /usuarios/me). Un 401 (token vencido o inválido) o una
  // cuenta suspendida (403, D-051) borran el token: si falla la conexión o el servidor, la sesión se
  // conserva para reintentar.
  const recuperarSesion = useCallback(() => {
    const savedToken = getToken()
    if (!savedToken) return
    getMe()
      .then((currentUser) => {
        setToken(savedToken)
        setUser(currentUser)
      })
      .catch((err) => {
        if (err.type === PROBLEMAS.CUENTA_SUSPENDIDA) {
          clearToken()
          setAvisoSesion(err.message)
        } else if (err.status === 401) clearToken()
        else setSessionError(true)
      })
      .finally(() => setLoading(false))
  }, [])

  // Al cargar la app, recupera la sesión guardada (si hay un token).
  useEffect(recuperarSesion, [recuperarSesion])

  // Si suspenden la cuenta con la sesión abierta, el próximo pedido a la API responde 403 y se cierra la
  // sesión en ese momento: ProtectedRoute lleva al login, que muestra el mensaje (D-051).
  useEffect(() => {
    const cerrarPorSuspension = (e) => {
      clearToken()
      setToken(null)
      setUser(null)
      setAvisoSesion(e.detail)
    }
    window.addEventListener(EVENTO_CUENTA_SUSPENDIDA, cerrarPorSuspension)
    return () => window.removeEventListener(EVENTO_CUENTA_SUSPENDIDA, cerrarPorSuspension)
  }, [])

  const reintentarSesion = () => {
    setSessionError(false)
    setLoading(true)
    recuperarSesion()
  }

  // El login devuelve el token y el usuario juntos. Lanza ApiError si las credenciales no son válidas.
  const login = async (email, password) => {
    const { accessToken, user: currentUser } = await loginRequest(normalizarEmail(email), password)
    saveToken(accessToken)
    setAvisoSesion('')
    setToken(accessToken)
    setUser(currentUser)
    return currentUser
  }

  // El registro no devuelve token: después se inicia sesión con las mismas credenciales.
  // Si ese login falla, la cuenta igual quedó creada: devuelve null para que Registro mande al login.
  const register = async (values) => {
    await registerRequest(armarRegistro(values))
    try {
      return await login(values.email, values.password)
    } catch {
      return null
    }
  }

  // Guarda los cambios del perfil y actualiza el usuario en toda la app (por ejemplo, el nombre del menú).
  const actualizarPerfil = async (body) => {
    const actualizado = await actualizarPerfilRequest(body)
    setUser(actualizado)
    return actualizado
  }

  const logout = () => {
    setSessionError(false)
    clearToken()
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        sessionError,
        avisoSesion,
        reintentarSesion,
        login,
        register,
        actualizarPerfil,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
