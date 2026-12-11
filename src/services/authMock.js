import { MENSAJES } from '../constants/mensajes.js'
import { ESTADOS_TECNICO, ROLES, ROLES_REGISTRO } from '../router/roles.js'
import { ApiError, PROBLEMAS } from './apiError.js'
import { BARRIOS_MOCK } from './catalogosService.js'
import { avisarCuentaSuspendida } from './sesion.js'
import { getToken } from './tokenStorage.js'

// Placeholder: "backend" simulado en localStorage hasta tener la API.
// Devuelve las mismas respuestas y errores que el contrato (docs/api-contract.md).
// Las contraseñas se guardan en texto plano SOLO porque es un mock local.
const USERS_KEY = 'urbanfix:users-v2'

// Simula el seed del backend (definición 1A). El real lee la contraseña de variables de entorno.
const ADMIN_SEED = {
  id: 'admin-seed',
  name: 'Administrador',
  email: 'admin@urbanfix.com',
  password: 'admin1234',
  role: ROLES.ADMIN,
}

function readUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY)) ?? []
    return users.some((u) => u.id === ADMIN_SEED.id) ? users : [ADMIN_SEED, ...users]
  } catch {
    return [ADMIN_SEED]
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

// Simula la demora de la red para que la interfaz maneje el estado de carga.
const DELAY_MS = 600
export const wait = () => new Promise((resolve) => setTimeout(resolve, DELAY_MS))

// Token simulado: "mock-token.<id>.<vencimiento>". Como el JWT real, vence a la hora (contrato, bloque 4).
// Un token vencido (o de una versión anterior, sin vencimiento) no identifica a nadie.
const TOKEN_PREFIX = 'mock-token.'
const TOKEN_DURATION_S = 3600
const crearToken = (userId) => `${TOKEN_PREFIX}${userId}.${Date.now() + TOKEN_DURATION_S * 1000}`
function getUserIdFromToken(token) {
  if (!token?.startsWith(TOKEN_PREFIX)) return null
  const [userId, vence] = token.slice(TOKEN_PREFIX.length).split('.')
  return Number(vence) > Date.now() ? userId : null
}

// El backend saca el usuario del token; los otros mocks lo usan para filtrar "lo mío".
// Como el backend, rechaza cualquier pedido de una cuenta suspendida aunque el token siga vigente (D-051).
export function getCurrentUserId() {
  const id = getUserIdFromToken(getToken())
  const user = id && readUsers().find((u) => u.id === id)
  if (user && estaSuspendida(user)) {
    avisarCuentaSuspendida(MENSAJES.cuentaSuspendida)
    throw errorCuentaSuspendida()
  }
  return id
}

// Para los datos de ejemplo de la consola (solicitudesMock).
export const findUser = (id) => readUsers().find((u) => u.id === id)

const estaSuspendida = (user) => user.accountStatus === 'SUSPENDED'
const errorCuentaSuspendida = () =>
  new ApiError({ type: PROBLEMAS.CUENTA_SUSPENDIDA, status: 403, detail: MENSAJES.cuentaSuspendida })

// Para la suspensión y la reactivación (adminMock).
export function setAccountStatus(id, accountStatus) {
  const users = readUsers()
  users.find((u) => u.id === id).accountStatus = accountStatus
  saveUsers(users)
}

// Barrios del técnico como { id, name }. Los usuarios guardados antes de este cambio tienen los nombres.
const barriosDe = (technician) =>
  technician.neighborhoodIds
    ? BARRIOS_MOCK.filter((b) => technician.neighborhoodIds.includes(b.id))
    : BARRIOS_MOCK.filter((b) => (technician.neighborhoods ?? []).includes(b.name))

// En el mock, el perfil técnico usa el mismo id que la cuenta.
const technicianId = (user) => user.technician?.id ?? user.id

// Identidad de la cuenta (contrato, bloque 5). `technician` solo trae id y approvalStatus.
const toUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone ?? null,
  role: user.role,
  accountStatus: user.accountStatus ?? 'ACTIVE',
  technician: user.technician
    ? {
        id: technicianId(user),
        approvalStatus: user.technician.approvalStatus,
      }
    : null,
  lastLoginAt: user.lastLoginAt ?? null,
  isTestUser: false,
})

const errorDeValidacion = (field, detail) =>
  new ApiError({ type: PROBLEMAS.VALIDACION, status: 400, detail, errors: [{ field, detail }] })

// Simula POST /auth/register (contrato, bloques 2 y 3). Devuelve el usuario, sin token.
export async function register({ role, name, email, password, phone, specialties, neighborhoodIds }) {
  await wait()
  // Igual que el backend: nunca aceptar "admin" desde el registro.
  if (!ROLES_REGISTRO.includes(role)) throw errorDeValidacion('role', MENSAJES.rolInvalido)
  if (email !== email.toLowerCase()) throw errorDeValidacion('email', MENSAJES.emailEnMayusculas)

  // Un barrio que no está en el catálogo devuelve 404 y no se crea la cuenta (contrato, bloque 3).
  if (role === ROLES.TECNICO && neighborhoodIds.some((id) => !BARRIOS_MOCK.some((b) => b.id === id))) {
    throw new ApiError({ type: PROBLEMAS.NO_ENCONTRADO, status: 404, detail: MENSAJES.barrioInvalido })
  }

  const users = readUsers()
  // Un email = un único rol (definición 3A).
  if (users.some((u) => u.email === email)) {
    throw new ApiError({ type: PROBLEMAS.EMAIL_REGISTRADO, status: 409, detail: MENSAJES.emailEnUso })
  }

  const id = crypto.randomUUID()
  const user = {
    id,
    name,
    email,
    password,
    role,
    accountStatus: 'ACTIVE',
    createdAt: new Date().toISOString(),
    // Cliente y técnico tienen teléfono; el Admin no (contrato, bloque 1C).
    phone,
    technician:
      role === ROLES.TECNICO ? { id, approvalStatus: ESTADOS_TECNICO.PENDIENTE, specialties, neighborhoodIds } : null,
  }
  saveUsers([...users, user])
  return toUser(user)
}

// Simula POST /auth/login.
export async function login(email, password) {
  await wait()
  const users = readUsers()
  const user = users.find((u) => u.email === email && u.password === password)
  if (!user) {
    throw new ApiError({ type: PROBLEMAS.CREDENCIALES, status: 401, detail: MENSAJES.credencialesInvalidas })
  }
  // Con las credenciales correctas, una cuenta suspendida recibe 403 (D-051).
  if (estaSuspendida(user)) throw errorCuentaSuspendida()
  // La respuesta trae el login anterior (null si es el primero) y se guarda el actual (contrato, bloque 4).
  const respuesta = {
    accessToken: crearToken(user.id),
    tokenType: 'Bearer',
    expiresIn: TOKEN_DURATION_S,
    user: toUser(user),
  }
  user.lastLoginAt = new Date().toISOString()
  saveUsers(users)
  return respuesta
}

// Simula GET /usuarios/me: devuelve el usuario dueño del token guardado.
export async function getMe() {
  await wait()
  const user = findUser(getCurrentUserId())
  if (!user) throw new ApiError({ type: PROBLEMAS.SESION_INVALIDA, status: 401, detail: MENSAJES.sesionInvalida })
  // La suspensión bloquea aunque el token siga vigente (D-051).
  if (estaSuspendida(user)) throw errorCuentaSuspendida()
  return toUser(user)
}

// Simula PATCH /usuarios/me (bloque 5B, D-040): todos editan su nombre; solo el cliente, su teléfono.
// Un body sin campos editables o con campos no permitidos para el rol devuelve 400 sin cambiar nada.
export async function actualizarPerfil(body) {
  await wait()
  const users = readUsers()
  const user = users.find((u) => u.id === getCurrentUserId())
  if (!user) throw new ApiError({ type: PROBLEMAS.SESION_INVALIDA, status: 401, detail: MENSAJES.sesionInvalida })
  if (estaSuspendida(user)) throw errorCuentaSuspendida()

  const permitidos = user.role === ROLES.CLIENTE ? ['name', 'phone'] : ['name']
  const campos = Object.keys(body ?? {})
  const noPermitido = campos.find((campo) => !permitidos.includes(campo))
  if (campos.length === 0) throw errorDeValidacion('body', 'Informá al menos un campo editable para tu rol.')
  if (noPermitido) throw errorDeValidacion(noPermitido, 'Este campo no se puede modificar.')
  if ('name' in body && !body.name.trim()) throw errorDeValidacion('name', MENSAJES.campoObligatorio)

  Object.assign(user, body)
  saveUsers(users)
  return toUser(user)
}

// --- Administración (contrato, bloques 20, 22 y 24) ---

// Simula GET /admin/usuarios?role=&accountStatus=. Sin teléfono (D-033).
export async function getUsuarios({ role, accountStatus } = {}) {
  await wait()
  return readUsers()
    .filter((u) => (!role || u.role === role) && (!accountStatus || (u.accountStatus ?? 'ACTIVE') === accountStatus))
    .map(({ id, name, email, role, accountStatus = 'ACTIVE', createdAt = null }) => ({
      id,
      name,
      email,
      role,
      accountStatus,
      createdAt,
    }))
}

// Simula GET /admin/tecnicos.
export async function getTecnicos() {
  await wait()
  return readUsers()
    .filter((u) => u.role === ROLES.TECNICO)
    .map((user) => ({
      id: technicianId(user),
      userId: user.id,
      name: user.name,
      email: user.email,
      accountStatus: user.accountStatus ?? 'ACTIVE',
      approvalStatus: user.technician.approvalStatus,
      specialties: (user.technician.specialties ?? []).map(({ category, licenseNumber = null }) => ({
        category,
        licenseNumber,
      })),
      neighborhoods: barriosDe(user.technician),
    }))
}

// Simula PATCH /admin/tecnicos/:id/aprobacion. Solo el Admin aprueba o rechaza (definición 2A).
export async function setAprobacion(id, approvalStatus) {
  await wait()
  if (![ESTADOS_TECNICO.APROBADO, ESTADOS_TECNICO.RECHAZADO].includes(approvalStatus)) {
    throw errorDeValidacion('approvalStatus', MENSAJES.estadoInvalido)
  }
  const users = readUsers()
  const tecnico = users.find((u) => u.role === ROLES.TECNICO && technicianId(u) === id)
  if (!tecnico) {
    throw new ApiError({ type: PROBLEMAS.NO_ENCONTRADO, status: 404, detail: MENSAJES.tecnicoNoEncontrado })
  }
  tecnico.technician = { ...tecnico.technician, approvalStatus }
  saveUsers(users)
  return { id, approvalStatus }
}
