// Aviso de que la cuenta fue suspendida mientras la sesión estaba abierta (D-051). Lo lanza cualquier
// pedido que reciba el 403 account-suspended (api.js con la API real, authMock con el mock) y lo escucha
// AuthContext, que cierra la sesión en ese momento y lleva al login con el mensaje.
export const EVENTO_CUENTA_SUSPENDIDA = 'urbanfix:cuenta-suspendida'

export const avisarCuentaSuspendida = (mensaje) =>
  window.dispatchEvent(new CustomEvent(EVENTO_CUENTA_SUSPENDIDA, { detail: mensaje }))
