// El backend rechaza los emails con mayúsculas (contrato, bloque 1A): se envían en minúsculas.
export const normalizarEmail = (email) => email.trim().toLowerCase()

// Número argentino sin prefijos: código de área sin 0 y número sin 15 (10 dígitos, por ejemplo 1164004700).
// Acepta que la persona escriba el +54 / +549 o el 0 del código de área, y los saca.
export function telefonoNacional(telefono) {
  let digitos = telefono.replace(/\D/g, '')
  if (telefono.trim().startsWith('+') || digitos.length > 11) digitos = digitos.replace(/^549?/, '')
  return digitos.replace(/^0/, '')
}

// La persona indica si su teléfono es celular o fijo, para guardar el prefijo correcto (pedido de Backend).
export const TIPOS_TELEFONO = [
  { value: 'MOBILE', label: 'Celular' },
  { value: 'LANDLINE', label: 'Fijo' },
]

// El contrato pide el número argentino en formato internacional y sin normalizar: lo arma el front
// (contrato, bloque 2). Celular: +54 9 + 10 dígitos. Fijo: +54 + 10 dígitos. El 15 no se puede sacar
// con seguridad, por eso la validación pide escribir el número sin 15.
export const telefonoInternacional = (telefono, tipo = 'MOBILE') =>
  `${tipo === 'LANDLINE' ? '+54' : '+549'}${telefonoNacional(telefono)}`

// Al revés: de un número guardado (+549… o +54…) saca si es celular o fijo, para editarlo.
export const tipoDeTelefono = (telefono = '') => (telefono.startsWith('+549') ? 'MOBILE' : 'LANDLINE')

// "Calle 123, Piso 2, Depto. B"
export const formatDireccionCompleta = ({ street, streetNumber, floor, apartment }) =>
  [`${street} ${streetNumber}`, floor && `Piso ${floor}`, apartment && `Depto. ${apartment}`].filter(Boolean).join(', ')
