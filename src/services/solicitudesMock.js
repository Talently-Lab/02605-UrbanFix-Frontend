import { MENSAJES } from '../constants/mensajes.js'
import { ESTADOS_SOLICITUD } from '../constants/solicitudes.js'
import { ESTADOS_TECNICO, ROLES } from '../router/roles.js'
import { ApiError, PROBLEMAS } from './apiError.js'
import { findUser, getCurrentUserId, getTecnicos, wait } from './authMock.js'
import { BARRIOS_MOCK } from './catalogosService.js'

// Placeholder: solicitudes simuladas en localStorage hasta tener la API.
// Cada listado devuelve los campos de su bloque del contrato (docs/api-contract.md). La dirección exacta
// y el teléfono nunca salen en los listados (D-018, D-032).
const SOLICITUDES_KEY = 'urbanfix:solicitudes-v1'

function readSolicitudes() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(SOLICITUDES_KEY)) ?? []
    // Las guardadas antes de este cambio usaban `currentOffer`.
    return guardadas.map(({ currentOffer, ...s }) => ({ ...s, offer: s.offer ?? currentOffer ?? null }))
  } catch {
    return []
  }
}

const saveSolicitudes = (solicitudes) => localStorage.setItem(SOLICITUDES_KEY, JSON.stringify(solicitudes))

const neighborhoodId = (s) => BARRIOS_MOCK.find((b) => b.name === s.neighborhoodName)?.id ?? null

// Campos comunes a todos los listados.
const resumen = (s) => ({
  id: s.id,
  category: s.category,
  description: s.description,
  neighborhoodId: neighborhoodId(s),
  neighborhoodName: s.neighborhoodName,
  preferredTime: s.preferredTime ?? 'ANY',
  status: s.status,
})

// Una oferta es vigente si sigue PENDING y no pasó su expiresAt (contrato, bloque 11). La solicitud puede
// seguir PENDING con la oferta vencida o rechazada: en ese caso el cliente tiene que elegir otro técnico.
const ofertaVigente = (s) =>
  s.status === ESTADOS_SOLICITUD.PENDIENTE &&
  s.offer?.status === 'PENDING' &&
  s.offer.expiresAt > new Date().toISOString()

// Simula GET /solicitudes/mias: las solicitudes del cliente autenticado (bloque 10). Sin datos del técnico
// hasta que acepta (RN-015 y RN-032). `offerExpiresAt` es el vencimiento de la oferta vigente, o null.
export async function getMisSolicitudes() {
  await wait()
  const clientId = getCurrentUserId()
  return readSolicitudes()
    .filter((s) => s.clientId === clientId)
    .map((s) => ({
      ...resumen(s),
      technicianId: s.technicianId,
      technicianName: s.technicianName,
      createdAt: s.createdAt,
      acceptedAt: s.acceptedAt ?? null,
      offerExpiresAt: ofertaVigente(s) ? s.offer.expiresAt : null,
    }))
}

// Simula GET /solicitudes: las ofertas vigentes dirigidas al técnico autenticado (bloque 11).
export async function getSolicitudesParaRevisar() {
  await wait()
  const technicianId = getCurrentUserId()
  return readSolicitudes()
    .filter((s) => ofertaVigente(s) && s.offer.technicianId === technicianId)
    .map((s) => ({
      ...resumen(s),
      offer: { id: s.offer.id, status: s.offer.status, createdAt: s.offer.createdAt, expiresAt: s.offer.expiresAt },
    }))
}

// Simula GET /tecnico/trabajos: las solicitudes asignadas al técnico autenticado (bloque 16).
export async function getMisTrabajos() {
  await wait()
  const technicianId = getCurrentUserId()
  return readSolicitudes()
    .filter((s) => s.technicianId === technicianId)
    .map((s) => ({
      ...resumen(s),
      acceptedAt: s.acceptedAt ?? null,
      completedAt: s.completedAt ?? null,
      cancelledAt: s.cancelledAt ?? null,
    }))
}

// Simula GET /admin/solicitudes?status=: todas (o las de un estado), con el barrio como único dato de
// ubicación (bloque 21). Incluye la descripción completa (precisión aprobada en S6-04).
export async function getTodasLasSolicitudes({ status } = {}) {
  await wait()
  return readSolicitudes()
    .filter((s) => !status || s.status === status)
    .map((s) => {
      const cliente = findUser(s.clientId)
      return {
        ...resumen(s),
        clientId: s.clientId,
        clientName: cliente?.name ?? 'Cliente de ejemplo',
        clientEmail: cliente?.email ?? null,
        technicianId: s.technicianId,
        technicianName: s.technicianName,
        createdAt: s.createdAt,
        acceptedAt: s.acceptedAt ?? null,
        completedAt: s.completedAt ?? null,
        cancelledAt: s.cancelledAt ?? null,
      }
    })
}

// --- Creación de solicitudes (contrato, bloques 8 y 9) ---

const ESTADOS_ACTIVOS = [ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO]
const VIGENCIA_OFERTA_HORAS = 24

// Técnicos aprobados y activos del oficio y el barrio, sin trabajos ACCEPTED o IN_PROGRESS (bloque 8).
async function tecnicosDisponibles({ category, neighborhoodId }) {
  const ocupados = readSolicitudes()
    .filter((s) => ESTADOS_ACTIVOS.includes(s.status))
    .map((s) => s.technicianId)
  return (await getTecnicos()).filter(
    (t) =>
      t.approvalStatus === ESTADOS_TECNICO.APROBADO &&
      t.accountStatus === 'ACTIVE' &&
      t.specialties.some((e) => e.category === category) &&
      t.neighborhoods.some((b) => b.id === neighborhoodId) &&
      !ocupados.includes(t.id),
  )
}

// Simula GET /tecnicos?category=&neighborhoodId=&requestId= (getTecnicos ya simula la demora).
// Sin nombre ni teléfono: el cliente los ve recién cuando el técnico acepta (RN-015 y RN-032).
// Con requestId, excluye a quienes rechazaron esa solicitud o dejaron vencer su oferta (RN-008).
export async function buscarTecnicos({ category, neighborhoodId, requestId }) {
  const solicitud = requestId && readSolicitudes().find((s) => s.id === requestId)
  const sinExcluidos = (t) => !solicitud || !tecnicosExcluidos(solicitud).includes(t.id)
  const tecnicos = (await tecnicosDisponibles({ category, neighborhoodId })).filter(sinExcluidos)
  return tecnicos.map(({ id, specialties, neighborhoods }) => ({
    id,
    specialties: specialties.map((e) => e.category),
    neighborhoods,
  }))
}

// Simula POST /solicitudes: crea la solicitud PENDING y la oferta al técnico elegido, que vence en 24 h (bloque 9).
export async function crearSolicitud({ technicianId, neighborhoodId, preferredTime = 'ANY', ...campos }) {
  const tecnico = (await tecnicosDisponibles({ category: campos.category, neighborhoodId })).find(
    (t) => t.id === technicianId,
  )
  if (!tecnico) {
    throw new ApiError({ type: PROBLEMAS.TECNICO_NO_DISPONIBLE, status: 409, detail: MENSAJES.tecnicoNoDisponible })
  }

  const ahora = new Date().toISOString()
  const solicitud = {
    id: crypto.randomUUID(),
    clientId: getCurrentUserId(),
    ...campos,
    neighborhoodName: BARRIOS_MOCK.find((b) => b.id === neighborhoodId)?.name ?? null,
    preferredTime,
    status: ESTADOS_SOLICITUD.PENDIENTE,
    technicianId: null,
    technicianName: null,
    createdAt: ahora,
    offer: { ...oferta(tecnico.id, tecnico.name, VIGENCIA_OFERTA_HORAS), createdAt: ahora },
  }
  saveSolicitudes([...readSolicitudes(), solicitud])

  const { id, status, createdAt, offer } = solicitud
  return {
    id,
    status,
    createdAt,
    offer: {
      id: offer.id,
      technicianId: offer.technicianId,
      status: offer.status,
      createdAt,
      expiresAt: offer.expiresAt,
    },
  }
}

// --- Acciones sobre una solicitud (contrato, bloques 12 a 19) ---

const ahoraISO = () => new Date().toISOString()
const conflicto = (type, detail) => new ApiError({ type, status: 409, detail })
const noEncontrada = () =>
  new ApiError({ type: PROBLEMAS.NO_ENCONTRADO, status: 404, detail: MENSAJES.solicitudNoEncontrada })

// Estado real de una oferta: una PENDING cuyo plazo pasó cuenta como EXPIRED aunque no se haya guardado así.
const estadoOferta = (o) => (o.status === 'PENDING' && o.expiresAt <= ahoraISO() ? 'EXPIRED' : o.status)

// Técnicos que rechazaron la solicitud o dejaron vencer su oferta: no pueden volver a recibirla (RN-008).
// Una oferta liberada (RELEASED) no excluye (D-050).
function tecnicosExcluidos(s) {
  const ofertas = [...(s.ofertasAnteriores ?? []), ...(s.offer ? [s.offer] : [])]
  return ofertas.filter((o) => ['REJECTED', 'EXPIRED'].includes(estadoOferta(o))).map((o) => o.technicianId)
}

// Busca la solicitud y la pasa a `cambiar`, que la modifica. Guarda el resultado y lo devuelve.
function actualizar(id, cambiar) {
  const solicitudes = readSolicitudes()
  const solicitud = solicitudes.find((s) => s.id === id)
  if (!solicitud) throw noEncontrada()
  const resultado = cambiar(solicitud, solicitudes)
  saveSolicitudes(solicitudes)
  return resultado
}

// Simula GET /solicitudes/:id. El cliente ve las suyas (con el teléfono del técnico una vez aceptada).
// El técnico ve la que tiene una oferta vigente para él o la que tiene asignada; la dirección exacta y el
// teléfono del cliente, solo mientras el trabajo está ACCEPTED o IN_PROGRESS (D-043).
export async function getSolicitud(id) {
  await wait()
  const usuario = findUser(getCurrentUserId())
  const s = readSolicitudes().find((solicitud) => solicitud.id === id)
  if (!s || !usuario) throw noEncontrada()

  const general = {
    ...resumen(s),
    technicianId: s.technicianId ?? null,
    technicianName: s.technicianName ?? null,
    createdAt: s.createdAt,
    acceptedAt: s.acceptedAt ?? null,
    completedAt: s.completedAt ?? null,
    cancelledAt: s.cancelledAt ?? null,
  }
  const asignada = [ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO].includes(s.status)

  if (usuario.role === ROLES.CLIENTE && s.clientId === usuario.id) {
    // Los técnicos de los datos de ejemplo no son usuarios: su teléfono viene guardado en la solicitud.
    const technicianPhone = findUser(s.technicianId)?.phone ?? s.technicianPhone ?? null
    return s.technicianId ? { ...general, technicianPhone } : general
  }
  if (usuario.role === ROLES.TECNICO && s.technicianId === usuario.id) {
    if (!asignada) return general
    return {
      ...general,
      address: {
        street: s.street ?? 'Calle de ejemplo',
        streetNumber: s.streetNumber ?? '123',
        floor: s.floor ?? null,
        apartment: s.apartment ?? null,
        directions: s.directions ?? null,
      },
      clientPhone: findUser(s.clientId)?.phone ?? null,
    }
  }
  if (usuario.role === ROLES.TECNICO && ofertaVigente(s) && s.offer.technicianId === usuario.id) return general
  throw noEncontrada()
}

// Simula POST /solicitudes/:id/ofertas: el cliente elige otro técnico (bloque 13).
export async function enviarOferta(id, technicianId) {
  await wait()
  const clientId = getCurrentUserId()
  const actual = readSolicitudes().find((s) => s.id === id)
  if (!actual || actual.clientId !== clientId) throw noEncontrada()
  if (ofertaVigente(actual)) throw conflicto(PROBLEMAS.OFERTA_VIGENTE, MENSAJES.ofertaVigente)
  if (actual.status !== ESTADOS_SOLICITUD.PENDIENTE || actual.technicianId) {
    throw conflicto(PROBLEMAS.ESTADO_INVALIDO, MENSAJES.estadoNoPermitido)
  }
  if (tecnicosExcluidos(actual).includes(technicianId)) {
    throw conflicto(PROBLEMAS.TECNICO_EXCLUIDO, MENSAJES.tecnicoExcluido)
  }
  const disponibles = await tecnicosDisponibles({ category: actual.category, neighborhoodId: neighborhoodId(actual) })
  const tecnico = disponibles.find((t) => t.id === technicianId)
  if (!tecnico) throw conflicto(PROBLEMAS.TECNICO_NO_DISPONIBLE, MENSAJES.tecnicoNoDisponible)

  return actualizar(id, (s) => {
    // La oferta anterior queda en el historial con su estado real (por ejemplo, EXPIRED).
    if (s.offer) s.ofertasAnteriores = [...(s.ofertasAnteriores ?? []), { ...s.offer, status: estadoOferta(s.offer) }]
    s.offer = oferta(tecnico.id, tecnico.name, VIGENCIA_OFERTA_HORAS)
    s.offer.createdAt = ahoraISO()
    const { id: offerId, status, createdAt, expiresAt } = s.offer
    return { id: offerId, requestId: s.id, technicianId: tecnico.id, status, createdAt, expiresAt }
  })
}

// Simula PATCH /solicitudes/:id/cancelar (bloque 19). El cliente cancela las suyas en PENDING. El admin, en
// PENDING o ACCEPTED por moderación, y en IN_PROGRESS en casos excepcionales (D-025, D-026).
export async function cancelarSolicitud(id) {
  await wait()
  const usuario = findUser(getCurrentUserId())
  const esAdmin = usuario?.role === ROLES.ADMIN
  const permitidos = esAdmin
    ? [ESTADOS_SOLICITUD.PENDIENTE, ESTADOS_SOLICITUD.ACEPTADA, ESTADOS_SOLICITUD.EN_CURSO]
    : [ESTADOS_SOLICITUD.PENDIENTE]

  return actualizar(id, (s) => {
    if (!esAdmin && s.clientId !== usuario?.id) throw noEncontrada()
    if (!permitidos.includes(s.status)) throw conflicto(PROBLEMAS.ESTADO_INVALIDO, MENSAJES.estadoNoPermitido)
    // Las ofertas vigentes se cierran como CANCELLED; las vencidas, como EXPIRED.
    if (s.offer?.status === 'PENDING') s.offer.status = estadoOferta(s.offer) === 'EXPIRED' ? 'EXPIRED' : 'CANCELLED'
    s.status = ESTADOS_SOLICITUD.CANCELADA
    s.cancelledAt = ahoraISO()
    return { id: s.id, status: s.status, cancelledAt: s.cancelledAt, cancelledById: usuario.id }
  })
}

// --- Acciones del técnico (contrato, bloques 14, 15, 17 y 18) ---

const ofertaNoDisponible = () => conflicto(PROBLEMAS.OFERTA_NO_DISPONIBLE, MENSAJES.ofertaNoDisponible)

// Simula PATCH /solicitudes/:id/aceptar. Exige una oferta vigente para el técnico y que no tenga otro trabajo
// activo. Al aceptar, sus demás ofertas pendientes se liberan (D-029): las vigentes pasan a RELEASED y las
// vencidas, a EXPIRED. Las solicitudes liberadas siguen PENDING para que el cliente elija a otro.
export async function aceptarOferta(id) {
  await wait()
  const tecnico = findUser(getCurrentUserId())
  return actualizar(id, (s, solicitudes) => {
    // Reintento: ya la aceptó este mismo técnico.
    if (s.status === ESTADOS_SOLICITUD.ACEPTADA && s.technicianId === tecnico.id) return aceptacion(s)
    if (!ofertaVigente(s) || s.offer.technicianId !== tecnico.id) throw ofertaNoDisponible()
    const ocupado = solicitudes.some(
      (otra) => otra.technicianId === tecnico.id && ESTADOS_ACTIVOS.includes(otra.status),
    )
    if (ocupado) throw conflicto(PROBLEMAS.TECNICO_OCUPADO, MENSAJES.tecnicoOcupado)

    for (const otra of solicitudes) {
      if (otra !== s && otra.offer?.status === 'PENDING' && otra.offer.technicianId === tecnico.id) {
        otra.offer.status = estadoOferta(otra.offer) === 'EXPIRED' ? 'EXPIRED' : 'RELEASED'
      }
    }
    s.status = ESTADOS_SOLICITUD.ACEPTADA
    s.technicianId = tecnico.id
    s.technicianName = tecnico.name
    s.acceptedAt = s.acceptedAt ?? ahoraISO()
    s.offer.status = 'ACCEPTED'
    return aceptacion(s)
  })
}

const aceptacion = (s) => ({
  id: s.id,
  status: s.status,
  technicianId: s.technicianId,
  acceptedAt: s.acceptedAt,
  offer: { id: s.offer.id, status: s.offer.status },
})

// Simula PATCH /solicitudes/:id/rechazar. La solicitud sigue PENDING y el técnico queda excluido (RN-008).
export async function rechazarOferta(id) {
  await wait()
  const technicianId = getCurrentUserId()
  return actualizar(id, (s) => {
    const propia = s.offer?.technicianId === technicianId
    // Reintento: ya la había rechazado.
    if (!(propia && s.offer.status === 'REJECTED') && !(ofertaVigente(s) && propia)) throw ofertaNoDisponible()
    s.offer.status = 'REJECTED'
    return { requestId: s.id, offerId: s.offer.id, status: s.offer.status }
  })
}

// Inicio y finalización: solo el técnico asignado (si no, 404); un estado incompatible devuelve 409 y el
// reintento sobre el estado ya alcanzado no cambia nada (bloques 17 y 18).
function avanzarTrabajo(id, { desde, hacia, fecha }) {
  const technicianId = getCurrentUserId()
  return actualizar(id, (s) => {
    if (s.technicianId !== technicianId) throw noEncontrada()
    if (s.status === desde) {
      s.status = hacia
      s[fecha] = ahoraISO()
    } else if (s.status !== hacia) {
      throw conflicto(PROBLEMAS.ESTADO_INVALIDO, MENSAJES.estadoNoPermitido)
    }
    return { id: s.id, status: s.status, technicianId, [fecha]: s[fecha] }
  })
}

// Simula PATCH /solicitudes/:id/iniciar: ACCEPTED → IN_PROGRESS (RN-026).
export async function iniciarTrabajo(id) {
  await wait()
  return avanzarTrabajo(id, {
    desde: ESTADOS_SOLICITUD.ACEPTADA,
    hacia: ESTADOS_SOLICITUD.EN_CURSO,
    fecha: 'updatedAt',
  })
}

// Simula PATCH /solicitudes/:id/completar: IN_PROGRESS → COMPLETED (D-028).
export async function completarTrabajo(id) {
  await wait()
  return avanzarTrabajo(id, {
    desde: ESTADOS_SOLICITUD.EN_CURSO,
    hacia: ESTADOS_SOLICITUD.COMPLETADA,
    fecha: 'completedAt',
  })
}

// --- Efectos de suspender una cuenta (contrato, bloque 25) ---

// Aplica a las solicitudes los efectos de suspender a `usuario`. Si tiene trabajos IN_PROGRESS y no se
// confirmó su cancelación, devuelve 409 sin cambiar nada.
// - Técnico (D-041, D-049): su trabajo ACCEPTED vuelve a PENDING sin técnico; el IN_PROGRESS se cancela; sus
//   ofertas pendientes pasan a RELEASED (o EXPIRED si ya vencieron).
// - Cliente (D-052): sus solicitudes PENDING, ACCEPTED e IN_PROGRESS se cancelan.
export function aplicarSuspension(usuario, { confirmarEnCurso, adminId }) {
  const solicitudes = readSolicitudes()
  const esTecnico = usuario.role === ROLES.TECNICO
  const esSuya = (s) => (esTecnico ? s.technicianId === usuario.id : s.clientId === usuario.id)
  if (!confirmarEnCurso && solicitudes.some((s) => esSuya(s) && s.status === ESTADOS_SOLICITUD.EN_CURSO)) {
    throw conflicto(PROBLEMAS.ESTADO_INVALIDO, MENSAJES.estadoNoPermitido)
  }

  const ahora = ahoraISO()
  const cancelar = (s) => {
    if (s.offer?.status === 'PENDING') s.offer.status = estadoOferta(s.offer) === 'EXPIRED' ? 'EXPIRED' : 'CANCELLED'
    s.status = ESTADOS_SOLICITUD.CANCELADA
    s.cancelledAt = ahora
    s.cancelledById = adminId
  }

  for (const s of solicitudes) {
    if (esTecnico && s.technicianId === usuario.id && s.status === ESTADOS_SOLICITUD.ACEPTADA) {
      s.status = ESTADOS_SOLICITUD.PENDIENTE
      s.technicianId = null
      s.technicianName = null
      if (s.offer) s.offer.unassignedAt = ahora
    } else if (esTecnico && s.technicianId === usuario.id && s.status === ESTADOS_SOLICITUD.EN_CURSO) {
      cancelar(s)
    } else if (esTecnico && s.offer?.status === 'PENDING' && s.offer.technicianId === usuario.id) {
      s.offer.status = estadoOferta(s.offer) === 'EXPIRED' ? 'EXPIRED' : 'RELEASED'
    } else if (!esTecnico && s.clientId === usuario.id && ESTADOS_CANCELABLES_POR_ADMIN.includes(s.status)) {
      cancelar(s)
    }
  }
  saveSolicitudes(solicitudes)
}

const ESTADOS_CANCELABLES_POR_ADMIN = [
  ESTADOS_SOLICITUD.PENDIENTE,
  ESTADOS_SOLICITUD.ACEPTADA,
  ESTADOS_SOLICITUD.EN_CURSO,
]

// --- Datos de ejemplo (solo en desarrollo) ---

const horasDesdeAhora = (horas) => new Date(Date.now() + horas * 60 * 60 * 1000).toISOString()
const diasAtras = (dias) => horasDesdeAhora(-dias * 24)

const oferta = (technicianId, technicianName, horasRestantes) => ({
  id: crypto.randomUUID(),
  technicianId,
  technicianName,
  status: 'PENDING',
  createdAt: horasDesdeAhora(horasRestantes - 24),
  expiresAt: horasDesdeAhora(horasRestantes),
})

function ejemplosCliente(clientId) {
  const base = { clientId, neighborhoodName: 'Palermo', preferredTime: 'ANY' }
  return [
    {
      ...base,
      category: 'ELECTRICITY',
      description: 'Salta la térmica al usar el horno',
      status: ESTADOS_SOLICITUD.PENDIENTE,
      technicianId: null,
      technicianName: null,
      offer: oferta('tecnico-ejemplo-1', 'Martín Ledesma', 18),
      createdAt: diasAtras(0),
    },
    {
      ...base,
      category: 'PLUMBING',
      description: 'Pérdida bajo la bacha de la cocina',
      status: ESTADOS_SOLICITUD.ACEPTADA,
      technicianId: 'tecnico-ejemplo-2',
      technicianName: 'Lucía Benítez',
      technicianPhone: '+5491155550102',
      offer: null,
      createdAt: diasAtras(1),
      acceptedAt: diasAtras(0.5),
    },
    {
      ...base,
      category: 'LOCKSMITH',
      description: 'Cambio de bombín en la puerta de entrada',
      status: ESTADOS_SOLICITUD.EN_CURSO,
      technicianId: 'tecnico-ejemplo-3',
      technicianName: 'Diego Paz',
      technicianPhone: '+5491155550103',
      offer: null,
      createdAt: diasAtras(2),
      acceptedAt: diasAtras(1.5),
    },
    {
      ...base,
      category: 'GAS',
      description: 'Revisión de estufa y calefón',
      status: ESTADOS_SOLICITUD.COMPLETADA,
      technicianId: 'tecnico-ejemplo-4',
      technicianName: 'Romina Acosta',
      technicianPhone: '+5491155550104',
      offer: null,
      createdAt: diasAtras(10),
      acceptedAt: diasAtras(9),
      completedAt: diasAtras(8),
    },
    {
      ...base,
      category: 'MASONRY',
      description: 'Humedad en la pared del dormitorio',
      status: ESTADOS_SOLICITUD.PENDIENTE,
      technicianId: null,
      technicianName: null,
      // El técnico la rechazó: la solicitud sigue PENDING y el cliente tiene que elegir otro.
      offer: { ...oferta('tecnico-ejemplo-5', 'Pablo Ríos', 12), status: 'REJECTED' },
      createdAt: diasAtras(1),
    },
    {
      ...base,
      category: 'LOCKSMITH',
      description: 'Copia de llaves y cambio de cerradura del balcón',
      status: ESTADOS_SOLICITUD.CANCELADA,
      technicianId: null,
      technicianName: null,
      offer: null,
      createdAt: diasAtras(6),
      cancelledAt: diasAtras(5),
    },
  ]
}

function ejemplosTecnico(technicianId, technicianName) {
  const base = { clientId: 'cliente-ejemplo', category: 'ELECTRICITY', preferredTime: 'ANY' }
  const pendiente = { ...base, status: ESTADOS_SOLICITUD.PENDIENTE, technicianId: null, technicianName: null }
  return [
    {
      ...pendiente,
      description: 'Salta la térmica al usar el horno',
      neighborhoodName: 'Balvanera',
      offer: oferta(technicianId, technicianName, 18),
      createdAt: diasAtras(0),
    },
    {
      ...pendiente,
      description: 'Luz de pasillo que parpadea',
      neighborhoodName: 'Villa Crespo',
      offer: oferta(technicianId, technicianName, 20),
      createdAt: diasAtras(0),
    },
    {
      ...pendiente,
      description: 'Cambiar tablero con llaves térmicas',
      neighborhoodName: 'Palermo',
      offer: oferta(technicianId, technicianName, 3),
      createdAt: diasAtras(1),
    },
    {
      ...base,
      description: 'Instalar un tomacorriente en el living',
      neighborhoodName: 'Almagro',
      status: ESTADOS_SOLICITUD.COMPLETADA,
      technicianId,
      technicianName,
      offer: null,
      createdAt: diasAtras(15),
      acceptedAt: diasAtras(14),
      completedAt: diasAtras(13),
    },
  ]
}

// Carga solicitudes de ejemplo para el usuario con sesión iniciada. Se usa desde la consola del navegador:
// urbanfixMock.cargarEjemplos() · urbanfixMock.vencerMisOfertas() · urbanfixMock.borrarSolicitudes()
function cargarEjemplos() {
  const user = findUser(getCurrentUserId())
  if (!user) return 'Iniciá sesión como cliente o técnico y volvé a probar.'

  const ejemplos =
    user.role === ROLES.TECNICO
      ? ejemplosTecnico(user.id, user.name)
      : user.role === ROLES.CLIENTE
        ? ejemplosCliente(user.id)
        : []
  if (ejemplos.length === 0)
    return 'El admin ve las solicitudes de todos: cargá ejemplos desde un cliente o un técnico.'

  const nuevas = ejemplos.map((solicitud) => ({ id: crypto.randomUUID(), ...solicitud }))
  saveSolicitudes([...readSolicitudes(), ...nuevas])
  return `Se cargaron ${nuevas.length} solicitudes de ejemplo. Recargá la página.`
}

if (import.meta.env.DEV) {
  window.urbanfixMock = {
    cargarEjemplos,
    // Simula que las ofertas del técnico con sesión iniciada vencieron o se las llevó otro: sirve para probar
    // el error al aceptar sin recargar la página.
    vencerMisOfertas: () => {
      const technicianId = getCurrentUserId()
      const solicitudes = readSolicitudes()
      for (const s of solicitudes) {
        if (s.offer?.technicianId === technicianId && s.offer.status === 'PENDING') s.offer.expiresAt = ahoraISO()
      }
      saveSolicitudes(solicitudes)
      return 'Listo: tus ofertas pendientes vencieron. Probá aceptar una sin recargar la página.'
    },
    borrarSolicitudes: () => {
      localStorage.removeItem(SOLICITUDES_KEY)
      return 'Solicitudes borradas. Recargá la página.'
    },
  }
}
