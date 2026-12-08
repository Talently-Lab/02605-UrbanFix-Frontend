import { api } from './api.js'
import { request, USE_MOCK } from './request.js'
import * as mock from './solicitudesMock.js'

// Contrato de API, bloques 10, 11, 16 y 21. Cada función devuelve un array ([] si no hay resultados).
export const getMisSolicitudes = () =>
  USE_MOCK ? mock.getMisSolicitudes() : request(() => api.get('/solicitudes/mias'))

export const getSolicitudesParaRevisar = () =>
  USE_MOCK ? mock.getSolicitudesParaRevisar() : request(() => api.get('/solicitudes'))

export const getMisTrabajos = () => (USE_MOCK ? mock.getMisTrabajos() : request(() => api.get('/tecnico/trabajos')))

// Bloque 21: filtro opcional `status`. Sin filtro no se manda el parámetro (vacío devuelve 400).
export const getTodasLasSolicitudes = ({ status } = {}) => {
  const params = status ? { status } : {}
  return USE_MOCK ? mock.getTodasLasSolicitudes(params) : request(() => api.get('/admin/solicitudes', { params }))
}

// Contrato, bloque 8: técnicos aprobados y disponibles para ese oficio y barrio. Devuelve un array.
// Con `requestId` (elegir otro técnico para una solicitud existente) excluye a quienes la rechazaron o
// dejaron vencer su oferta.
export const buscarTecnicos = ({ category, neighborhoodId, requestId }) =>
  USE_MOCK
    ? mock.buscarTecnicos({ category, neighborhoodId, requestId })
    : request(() => api.get('/tecnicos', { params: { category, neighborhoodId, requestId } }))

// Contrato, bloques 9A y 9B: crea la solicitud y la oferta al técnico elegido. Devuelve { id, status, createdAt, offer }.
export const crearSolicitud = (body) =>
  USE_MOCK ? mock.crearSolicitud(body) : request(() => api.post('/solicitudes', body))

// Contrato, bloques 12A y 12B: el detalle según quién consulta. El técnico asignado recibe además la
// dirección y el teléfono del cliente mientras el trabajo está ACCEPTED o IN_PROGRESS.
export const getSolicitud = (id) => (USE_MOCK ? mock.getSolicitud(id) : request(() => api.get(`/solicitudes/${id}`)))

// Contrato, bloque 13: el cliente elige otro técnico para una solicitud PENDING sin oferta vigente.
export const enviarOferta = (id, technicianId) =>
  USE_MOCK
    ? mock.enviarOferta(id, technicianId)
    : request(() => api.post(`/solicitudes/${id}/ofertas`, { technicianId }))

// Contrato, bloque 19: el cliente cancela en PENDING; el admin, en PENDING o ACCEPTED (e IN_PROGRESS en casos
// excepcionales).
export const cancelarSolicitud = (id) =>
  USE_MOCK ? mock.cancelarSolicitud(id) : request(() => api.patch(`/solicitudes/${id}/cancelar`))

// Contrato, bloques 14 y 15: el técnico acepta o rechaza la oferta vigente que recibió. Si la oferta ya no
// está disponible (venció, se liberó o se canceló) o el técnico tiene otro trabajo activo, devuelve 409.
export const aceptarOferta = (id) =>
  USE_MOCK ? mock.aceptarOferta(id) : request(() => api.patch(`/solicitudes/${id}/aceptar`))

export const rechazarOferta = (id) =>
  USE_MOCK ? mock.rechazarOferta(id) : request(() => api.patch(`/solicitudes/${id}/rechazar`))

// Contrato, bloques 17 y 18: el técnico asignado inicia (ACCEPTED → IN_PROGRESS) y completa
// (IN_PROGRESS → COMPLETED) el trabajo.
export const iniciarTrabajo = (id) =>
  USE_MOCK ? mock.iniciarTrabajo(id) : request(() => api.patch(`/solicitudes/${id}/iniciar`))

export const completarTrabajo = (id) =>
  USE_MOCK ? mock.completarTrabajo(id) : request(() => api.patch(`/solicitudes/${id}/completar`))
