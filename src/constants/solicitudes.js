// Estados de una solicitud, con los valores que usan la base de datos y la API (confirmados por Backend).
// El rechazo del técnico no es un estado: la solicitud vuelve a PENDING (D-014).
export const ESTADOS_SOLICITUD = {
  PENDIENTE: 'PENDING',
  ACEPTADA: 'ACCEPTED',
  EN_CURSO: 'IN_PROGRESS',
  COMPLETADA: 'COMPLETED',
  CANCELADA: 'CANCELLED',
}

// Horario preferido (contrato, bloque 9A). Si no se elige, el backend usa ANY.
export const HORARIOS = [
  { value: 'MORNING', label: 'Mañana' },
  { value: 'AFTERNOON', label: 'Tarde' },
  { value: 'ANY', label: 'Me da lo mismo' },
]

export const getHorarioLabel = (value) => HORARIOS.find((h) => h.value === value)?.label ?? value
