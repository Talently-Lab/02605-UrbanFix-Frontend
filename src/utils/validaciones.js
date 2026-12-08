import { MATRICULAS } from '../constants/especialidades.js'
import { MENSAJES } from '../constants/mensajes.js'
import { telefonoNacional } from './formato.js'
import { ROLES } from '../router/roles.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_MIN = 8
const TELEFONO_DIGITOS = 10 // Código de área sin 0 + número sin 15 (contrato, bloque 2).

// Cada validador devuelve { campo: mensaje }; objeto vacío = formulario válido.
export function validarLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = MENSAJES.campoObligatorio
  else if (!EMAIL_REGEX.test(email.trim())) errors.email = MENSAJES.emailInvalido
  if (!password) errors.password = MENSAJES.campoObligatorio
  return errors
}

export function validarRegistro(values) {
  const { role, name, email, phone, password, specialties, licenses, neighborhoods } = values
  const errors = {}

  if (!role) errors.role = MENSAJES.rolObligatorio
  if (!name.trim()) errors.name = MENSAJES.campoObligatorio
  if (!email.trim()) errors.email = MENSAJES.campoObligatorio
  else if (!EMAIL_REGEX.test(email.trim())) errors.email = MENSAJES.emailInvalido
  if (!phone.trim()) errors.phone = MENSAJES.campoObligatorio
  else if (telefonoNacional(phone).length !== TELEFONO_DIGITOS) errors.phone = MENSAJES.telefonoInvalido
  if (!password) errors.password = MENSAJES.campoObligatorio
  else if (password.length < PASSWORD_MIN) errors.password = MENSAJES.passwordCorta

  if (role === ROLES.TECNICO) {
    if (specialties.length === 0) errors.specialties = MENSAJES.especialidadesObligatorias
    // Matrícula obligatoria para Gas y Electricidad (D-016).
    Object.keys(MATRICULAS).forEach((codigo) => {
      if (specialties.includes(codigo) && !licenses[codigo]?.trim())
        errors[`license-${codigo}`] = MENSAJES.campoObligatorio
    })
    if (neighborhoods.length === 0) errors.neighborhoods = MENSAJES.barriosObligatorios
  }

  return errors
}

// Perfil (contrato, bloque 5B): el nombre es obligatorio; el teléfono solo lo edita el cliente.
export function validarPerfil({ name, phone }, { editaTelefono }) {
  const errors = {}
  if (!name.trim()) errors.name = MENSAJES.campoObligatorio
  if (editaTelefono) {
    if (!phone.trim()) errors.phone = MENSAJES.campoObligatorio
    else if (telefonoNacional(phone).length !== TELEFONO_DIGITOS) errors.phone = MENSAJES.telefonoInvalido
  }
  return errors
}

export const DESCRIPCION_MIN = 20
export const DESCRIPCION_MAX = 500

// Detalles de "Crear solicitud" (contrato, bloque 9A). Piso, depto, indicaciones y horario son opcionales.
export function validarSolicitud({ category, description, neighborhoodId, street, streetNumber }) {
  const errors = {}
  if (!category) errors.category = MENSAJES.oficioObligatorio
  const largo = description.trim().length
  if (largo === 0) errors.description = MENSAJES.descripcionObligatoria
  else if (largo < DESCRIPCION_MIN) errors.description = MENSAJES.descripcionCorta
  else if (largo > DESCRIPCION_MAX) errors.description = MENSAJES.descripcionLarga
  if (!neighborhoodId) errors.neighborhoodId = MENSAJES.barrioObligatorio
  if (!street.trim()) errors.street = MENSAJES.campoObligatorio
  if (!streetNumber.trim()) errors.streetNumber = MENSAJES.campoObligatorio
  return errors
}
