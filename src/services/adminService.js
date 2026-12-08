import { api } from './api.js'
import * as mock from './authMock.js'
import { request, USE_MOCK } from './request.js'

// Contrato de API, bloques 20, 22 y 24.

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
