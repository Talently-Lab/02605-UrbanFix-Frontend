// El backend rechaza los emails con mayúsculas (contrato, bloque 1A): se envían en minúsculas.
export const normalizarEmail = (email) => email.trim().toLowerCase()

// Número argentino sin prefijos: código de área sin 0 y número sin 15 (10 dígitos, por ejemplo 1164004700).
// Acepta que la persona escriba el +54 / +549 o el 0 del código de área, y los saca.
export function telefonoNacional(telefono) {
  let digitos = telefono.replace(/\D/g, '')
  if (telefono.trim().startsWith('+') || digitos.length > 11) digitos = digitos.replace(/^549?/, '')
  return digitos.replace(/^0/, '')
}

// El contrato pide el número argentino en formato internacional y sin normalizar: lo arma el front
// (contrato, bloque 2). Se envía como celular (+54 9). El 15 no se puede sacar con seguridad, por eso
// la validación pide escribir el número sin 15.
export const telefonoInternacional = (telefono) => `+549${telefonoNacional(telefono)}`
