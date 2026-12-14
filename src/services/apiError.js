import { MENSAJES } from '../constants/mensajes.js'

// Tipos de problema del contrato que el front usa para decidir qué hacer.
export const PROBLEMAS = {
  VALIDACION: '/problems/validation-error',
  EMAIL_REGISTRADO: '/problems/email-already-registered',
  CREDENCIALES: '/problems/invalid-credentials',
  SESION_INVALIDA: '/problems/invalid-token',
  // 403 (contrato, errores, bloque 5): cuenta suspendida y rol sin permiso.
  CUENTA_SUSPENDIDA: '/problems/account-suspended',
  PROHIBIDO: '/problems/forbidden',
  NO_ENCONTRADO: '/problems/not-found',
  // El técnico elegido dejó de estar disponible: hay que volver a elegir (contrato, errores 409).
  TECNICO_NO_DISPONIBLE: '/problems/technician-not-eligible',
  // Conflictos de las acciones sobre solicitudes y ofertas (contrato, errores 409).
  OFERTA_NO_DISPONIBLE: '/problems/offer-not-available',
  OFERTA_VIGENTE: '/problems/active-offer-exists',
  TECNICO_EXCLUIDO: '/problems/technician-excluded',
  TECNICO_OCUPADO: '/problems/technician-unavailable',
  ESTADO_INVALIDO: '/problems/invalid-state',
  ERROR_INTERNO: '/problems/internal-error',
}

// Errores al ofertar que significan "ese técnico ya no se puede elegir": dejó de cumplir los requisitos, ya
// rechazó o dejó vencer esta solicitud, o tomó otro trabajo. Hay que actualizar la lista para elegir otro.
export const TECNICO_YA_NO_DISPONIBLE = [
  PROBLEMAS.TECNICO_NO_DISPONIBLE,
  PROBLEMAS.TECNICO_EXCLUIDO,
  PROBLEMAS.TECNICO_OCUPADO,
]

// Error con el formato del contrato (RFC 9457). `message` es el `detail` que se muestra a la persona;
// `errors` trae los campos del formulario que fallaron.
export class ApiError extends Error {
  constructor({ type = PROBLEMAS.ERROR_INTERNO, status = 500, detail = MENSAJES.errorInesperado, errors = [] } = {}) {
    super(detail)
    this.name = 'ApiError'
    this.type = type
    this.status = status
    this.errors = errors
  }

  // { campo: mensaje }, para mostrar cada error debajo de su campo.
  get fieldErrors() {
    return Object.fromEntries(this.errors.map(({ field, detail }) => [field, detail]))
  }
}
