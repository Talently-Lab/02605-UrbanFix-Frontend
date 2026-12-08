import { Check } from 'lucide-react'

// Sin el paso "Confirmar": lo pidió UX/UI. Al enviar se pasa directo a Mis solicitudes.
const PASOS_SOLICITUD = ['Servicio', 'Detalles', 'Elegir técnico']

// Indicador de pasos de "Crear solicitud" (Figma C2/C3). `actual` es el índice del paso en pantalla.
// Escritorio: círculos numerados con conectores. Celular: barra de segmentos y "Paso N de 3 · Nombre".
export default function PasosSolicitud({ actual }) {
  return (
    <>
      <div className="flex flex-col gap-2 lg:hidden">
        <div className="flex gap-1.5" aria-hidden="true">
          {PASOS_SOLICITUD.map((paso, i) => (
            <span
              key={paso}
              className={`h-1.5 flex-1 rounded-full ${i < actual ? 'bg-success' : i === actual ? 'bg-primary' : 'bg-border'}`}
            />
          ))}
        </div>
        <p className="text-caption text-ink-muted">
          Paso {actual + 1} de {PASOS_SOLICITUD.length} · {PASOS_SOLICITUD[actual]}
        </p>
      </div>

      <ol className="hidden flex-wrap items-center gap-2 lg:flex">
        {PASOS_SOLICITUD.map((paso, i) => {
          const completo = i < actual
          const esActual = i === actual
          const ultimo = i === PASOS_SOLICITUD.length - 1
          return (
            <li key={paso} className="flex items-center gap-2" aria-current={esActual ? 'step' : undefined}>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[0.8125rem] font-bold ${
                  completo
                    ? 'bg-success text-sobre-oscuro'
                    : esActual
                      ? 'bg-primary text-sobre-oscuro'
                      : 'border-[1.5px] border-border-strong bg-surface-100 text-ink-muted'
                }`}
              >
                {completo ? <Check className="h-4 w-4" strokeWidth={2} aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={`text-input leading-6 ${
                  esActual ? 'font-bold text-primary' : completo ? 'font-medium text-ink' : 'font-medium text-ink-muted'
                }`}
              >
                {paso}
                {completo && <span className="sr-only"> (completo)</span>}
              </span>
              {!ultimo && (
                <span className={`ml-1 h-0.5 w-10 ${completo ? 'bg-success' : 'bg-border'}`} aria-hidden="true" />
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
