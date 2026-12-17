// Una cuenta suspendida se muestra como suspendida aunque sea de un técnico; si no, manda la aprobación del técnico.
export function estadoDeCuenta({ accountStatus, approvalStatus }) {
  if (accountStatus === 'SUSPENDED') return 'SUSPENDIDO'
  if (approvalStatus === 'PENDING') return 'POR_APROBAR'
  if (approvalStatus === 'REJECTED') return 'RECHAZADO'
  return 'ACTIVO'
}
