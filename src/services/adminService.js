import * as adminMock from './adminMock.js'
import { api } from './api.js'
import * as mock from './authMock.js'
import { request, USE_MOCK } from './request.js'

// Contrato de API, bloques 20, 22, 24, 25 y 26.

// Filtros opcionales del contrato: el backend responde 400 si llega un parámetro vacío, así que solo se
// envían los que tienen valor.
const soloConValor = (filtros = {}) => Object.fromEntries(Object.entries(filtros).filter(([, valor]) => valor))

// [{ id, name, email, role, accountStatus, createdAt }]. Filtros: role y accountStatus (bloque 20).
export const getUsuarios = (filtros) =>
  USE_MOCK
    ? mock.getUsuarios(soloConValor(filtros))
    : request(() => api.get('/admin/usuarios', { params: soloConValor(filtros) }))

// [{ id, userId, name, email, accountStatus, approvalStatus, specialties, neighborhoods }]
export const getTecnicos = () => (USE_MOCK ? mock.getTecnicos() : request(() => api.get('/admin/tecnicos')))

// approvalStatus: APPROVED o REJECTED. `id` es el del perfil técnico, no el de la cuenta.
export const setAprobacion = (id, approvalStatus) =>
  USE_MOCK
    ? mock.setAprobacion(id, approvalStatus)
    : request(() => api.patch(`/admin/tecnicos/${id}/aprobacion`, { approvalStatus }))

// Bloque 25. Si la cuenta tiene trabajos en curso, el backend responde 409 (invalid-state) salvo que se
// confirme su cancelación: `confirmarCancelacion` manda { confirmInProgressCancellation: true }. Sin
// confirmar no se manda body (el backend rechaza false y null como confirmación).
export const suspenderUsuario = (id, { confirmarCancelacion = false } = {}) =>
  USE_MOCK
    ? adminMock.suspenderUsuario(id, { confirmInProgressCancellation: confirmarCancelacion })
    : request(() =>
        api.patch(
          `/admin/usuarios/${id}/suspender`,
          confirmarCancelacion ? { confirmInProgressCancellation: true } : undefined,
        ),
      )

// Bloque 26. No recupera las solicitudes que se cancelaron al suspender.
export const reactivarUsuario = (id) =>
  USE_MOCK ? adminMock.reactivarUsuario(id) : request(() => api.patch(`/admin/usuarios/${id}/reactivar`))
