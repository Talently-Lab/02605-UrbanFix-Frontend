import DetalleSolicitud from './DetalleSolicitud.jsx'

// Escritorio: la lista a la izquierda y el detalle de la seleccionada a la derecha (Design QA, C4 punto 4 y técnico
// punto 1). El panel queda fijo al bajar por la lista. En celular no se usa: cada tarjeta abre /solicitudes/:id.
export default function ListaConDetalle({ seleccionadaId, onCambio, onRechazada, children }) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="flex min-w-0 flex-col gap-8">{children}</div>
      <aside
        aria-label="Detalle de la solicitud"
        className="sticky top-4 flex max-h-[calc(100dvh-2rem)] flex-col gap-6 overflow-y-auto rounded-xl"
      >
        {seleccionadaId ? (
          // `key`: al elegir otra solicitud, el detalle arranca de cero (sin avisos ni diálogos de la anterior).
          <DetalleSolicitud key={seleccionadaId} id={seleccionadaId} onCambio={onCambio} onRechazada={onRechazada} />
        ) : (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-body-sm text-ink-muted">
            Elegí una solicitud para ver el detalle.
          </p>
        )}
      </aside>
    </div>
  )
}
