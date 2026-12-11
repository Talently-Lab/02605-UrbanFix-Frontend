import axios from 'axios'
import { avisarCuentaSuspendida } from './sesion.js'
import { clearToken, getToken } from './tokenStorage.js'

// Cliente de la API: todas las llamadas al backend pasan por acá.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
})

// Antes de cada pedido: si hay sesión, manda el token.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Después de cada respuesta: un 401 significa que el token venció o no es válido.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // En el login, un 401 es "contraseña incorrecta": se muestra el error en el formulario.
    // Un 403 (rol sin permiso, técnico sin aprobar) no cierra la sesión: se muestra el mensaje.
    const isLoginRequest = error.config?.url === '/auth/login'
    if (error.response?.status === 401 && !isLoginRequest) {
      clearToken()
      window.location.replace('/login')
    }
    // Excepción: si la cuenta fue suspendida con la sesión abierta, se cierra la sesión (D-051). En el login no
    // hace falta: ahí el error se muestra en el formulario.
    const problema = error.response?.data
    if (problema?.type === '/problems/account-suspended' && !isLoginRequest) avisarCuentaSuspendida(problema.detail)
    return Promise.reject(error)
  },
)
