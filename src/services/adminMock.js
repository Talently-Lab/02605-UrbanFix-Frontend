import { MENSAJES } from '../constants/mensajes.js'
import { ROLES } from '../router/roles.js'
import { ApiError, PROBLEMAS } from './apiError.js'
import { findUser, getCurrentUserId, setAccountStatus, wait } from './authMock.js'
import { aplicarSuspension } from './solicitudesMock.js'

// Placeholder: suspensión y reactivación de cuentas en localStorage (contrato, bloques 25 y 26).
// Va en su propio archivo porque toca usuarios (authMock) y solicitudes (solicitudesMock).

function cuentaAdministrable(id) {
  const usuario = findUser(id)
  if (!usuario) {
    throw new ApiError({ type: PROBLEMAS.NO_ENCONTRADO, status: 404, detail: MENSAJES.usuarioNoEncontrado })
  }
  // Solo cuentas de clientes y técnicos: un admin, incluido uno mismo, no se suspende ni se reactiva (403).
  if (usuario.role === ROLES.ADMIN) {
    throw new ApiError({ type: PROBLEMAS.PROHIBIDO, status: 403, detail: MENSAJES.rolSinPermiso })
  }
  return usuario
}

const respuesta = (usuario, accountStatus) => ({ id: usuario.id, role: usuario.role, accountStatus })

// Simula PATCH /admin/usuarios/:id/suspender. Si la cuenta tiene trabajos en curso, devuelve 409 salvo que
// llegue confirmInProgressCancellation: true. Volver a suspender una cuenta suspendida no repite efectos.
export async function suspenderUsuario(id, { confirmInProgressCancellation = false } = {}) {
  await wait()
  const usuario = cuentaAdministrable(id)
  if (usuario.accountStatus === 'SUSPENDED') return respuesta(usuario, 'SUSPENDED')
  aplicarSuspension(usuario, { confirmarEnCurso: confirmInProgressCancellation === true, adminId: getCurrentUserId() })
  setAccountStatus(id, 'SUSPENDED')
  return respuesta(usuario, 'SUSPENDED')
}

// Simula PATCH /admin/usuarios/:id/reactivar. No restaura solicitudes ni ofertas (D-053).
export async function reactivarUsuario(id) {
  await wait()
  const usuario = cuentaAdministrable(id)
  setAccountStatus(id, 'ACTIVE')
  return respuesta(usuario, 'ACTIVE')
}
