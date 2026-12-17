// Esqueletos de carga (Design QA: en lugar del spinner, para que la página no salte cuando llegan los datos).
// Son decorativos: CargaDatos anuncia la carga al lector de pantalla.

function Barra({ className = '' }) {
  return <span className={`block animate-pulse rounded-sm bg-surface-200 ${className}`} />
}

// Con la forma de SolicitudCard.
export function EsqueletoTarjeta() {
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-surface-200 bg-surface-100 p-5">
      <div className="flex items-center gap-3">
        <Barra className="h-11 w-11 rounded-md lg:h-12 lg:w-12" />
        <Barra className="h-5 w-32" />
        <Barra className="ml-auto h-6 w-20 rounded-full" />
      </div>
      <Barra className="h-4 w-full" />
      <Barra className="h-4 w-2/3" />
      <Barra className="h-4 w-40" />
    </div>
  )
}

export function EsqueletoLista({ cantidad = 3 }) {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: cantidad }, (_, i) => (
        <EsqueletoTarjeta key={i} />
      ))}
    </div>
  )
}

// Con la forma del detalle: encabezado y dos bloques.
export function EsqueletoDetalle() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <Barra className="h-12 w-12 rounded-full" />
        <Barra className="h-7 w-40" />
        <Barra className="ml-auto h-6 w-20 rounded-full" />
      </div>
      {[0, 1].map((i) => (
        <div key={i} className="flex flex-col gap-3 rounded-xl border border-surface-200 bg-surface-100 p-5 lg:p-6">
          <Barra className="h-5 w-32" />
          <Barra className="h-4 w-full" />
          <Barra className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}
