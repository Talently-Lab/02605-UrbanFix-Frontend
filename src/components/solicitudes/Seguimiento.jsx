import { Check, X } from 'lucide-react'
import { ESTADOS_SOLICITUD } from '../../constants/solicitudes.js'
import { formatFechaHora, formatFechaHoraBreve } from '../../utils/fechas.js'

const HECHO = 'hecho'
const ACTUAL = 'actual'
const PROXIMO = 'proximo'
const CANCELADO = 'cancelado'

// Pasos que ya pasaron según el estado. "Enviada" y "Esperando respuesta" no tienen fecha en el contrato, y
// "En curso" tampoco (no hay startedAt): se muestran sin fecha hasta que backend la mande.
function armarPasos(solicitud, esCliente) {
  const { status, createdAt, acceptedAt, completedAt, cancelledAt, offerExpiresAt, startedAt } = solicitud
  // El técnico que ve una solicitud pendiente es el que tiene la oferta. El cliente la tiene vigente si hay vencimiento.
  const conOferta = !esCliente || Boolean(offerExpiresAt)

  const pasos = [
    { id: 'creada', titulo: 'Solicitud creada', fecha: createdAt },
    { id: 'enviada', titulo: 'Enviada al técnico' },
    { id: 'esperando', titulo: 'Esperando respuesta' },
    { id: 'aceptada', titulo: 'Aceptada', fecha: acceptedAt },
    { id: 'en-curso', titulo: 'En curso', fecha: startedAt },
    { id: 'completada', titulo: 'Completada', fecha: completedAt },
  ]
  const marcar = (hechos, actual) =>
    pasos.map((p, i) => ({ ...p, estado: i < hechos ? HECHO : i === actual ? ACTUAL : PROXIMO }))

  switch (status) {
    case ESTADOS_SOLICITUD.PENDIENTE: {
      const lista = marcar(2, 2)
      lista[2] = conOferta
        ? { ...lista[2], detalle: offerExpiresAt && `hasta el ${formatFechaHoraBreve(offerExpiresAt)}` }
        : { ...lista[2], titulo: 'Sin técnico asignado', detalle: 'elegí otro técnico para continuar' }
      return lista
    }
    case ESTADOS_SOLICITUD.ACEPTADA:
      return marcar(4)
    case ESTADOS_SOLICITUD.EN_CURSO:
      return marcar(4, 4)
    case ESTADOS_SOLICITUD.COMPLETADA:
      return marcar(6)
    default: {
      // Cancelada: los pasos que llegó a cumplir y, al final, la cancelación. Los que no ocurrieron no se muestran.
      const hechos = acceptedAt ? 4 : 2
      return [
        ...marcar(hechos).slice(0, hechos),
        { id: 'cancelada', titulo: 'Cancelada', fecha: cancelledAt, estado: CANCELADO },
      ]
    }
  }
}

const TEXTO_ESTADO = { [HECHO]: 'Hecho', [ACTUAL]: 'Paso actual', [PROXIMO]: 'Pendiente', [CANCELADO]: 'Cancelada' }

function Marca({ estado }) {
  if (estado === HECHO) {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-sobre-oscuro">
        <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
    )
  }
  if (estado === CANCELADO) {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger text-sobre-oscuro">
        <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
      </span>
    )
  }
  return (
    <span
      className={`h-5 w-5 shrink-0 rounded-full border-2 ${estado === ACTUAL ? 'border-accent' : 'border-surface-200'}`}
    />
  )
}

// Seguimiento paso a paso (Design QA, C4 punto 3 y T3 punto 3): Solicitud creada → Enviada al técnico →
// Esperando respuesta → Aceptada → En curso → Completada, con la fecha de los pasos hechos.
export default function Seguimiento({ solicitud, esCliente }) {
  const pasos = armarPasos(solicitud, esCliente)
  return (
    <ol className="flex flex-col gap-3">
      {pasos.map(({ id, titulo, fecha, detalle, estado }) => (
        <li key={id} className="flex items-center gap-3 text-body-sm">
          <Marca estado={estado} />
          <span className={estado === PROXIMO ? 'text-ink-muted' : 'text-ink'}>
            <span className="sr-only">{TEXTO_ESTADO[estado]}: </span>
            <span className={estado === PROXIMO ? '' : 'font-semibold'}>{titulo}</span>
            {fecha && estado !== PROXIMO && <span className="text-ink-muted"> · {formatFechaHora(fecha)}</span>}
            {detalle && <span className="text-ink-muted"> · {detalle}</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}
