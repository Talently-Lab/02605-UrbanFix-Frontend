import { Ban, Check, Clock, X } from 'lucide-react'

// Etiqueta de estado de la cuenta (Design QA, D1; Figma: Componentes › Estados): esquinas de 6 px, borde, fondo
// blanco e ícono. Se distingue de los badges de las solicitudes, por eso "Pendiente" acá es "Por aprobar".
const ESTADOS = {
  POR_APROBAR: { texto: 'Por aprobar', icono: Clock, clases: 'border-warning text-warning' },
  ACTIVO: { texto: 'Activo', icono: Check, clases: 'border-success text-success' },
  RECHAZADO: { texto: 'Rechazado', icono: X, clases: 'border-border-strong text-ink-muted' },
  SUSPENDIDO: { texto: 'Suspendido', icono: Ban, clases: 'border-danger text-danger' },
}

export default function EstadoCuenta({ estado }) {
  const { texto, icono: Icono, clases } = ESTADOS[estado]
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[6px] border bg-surface-100 px-2 py-0.5 text-body-sm font-semibold whitespace-nowrap ${clases}`}
    >
      <Icono className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      {texto}
    </span>
  )
}
