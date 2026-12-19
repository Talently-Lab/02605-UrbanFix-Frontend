import Alert from '../ui/Alert.jsx'
import Spinner from '../ui/Spinner.jsx'

// Muestra el spinner mientras carga, el error si falló y, si salió bien, el contenido.
// `texto` se muestra debajo del spinner (y lo lee el lector de pantalla).
// Con `esqueleto`, se muestra eso en lugar del spinner, con la forma de lo que va a cargar.
export default function CargaDatos({ loading, error, texto = 'Cargando…', esqueleto, children }) {
  if (loading && esqueleto) {
    return (
      <div aria-busy="true">
        <span className="sr-only" role="status">
          {texto}
        </span>
        {esqueleto}
      </div>
    )
  }
  if (loading) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-ink-muted" aria-busy="true">
        <Spinner className="h-8 w-8" label={texto} />
        <p aria-hidden="true" className="text-body-sm">
          {texto}
        </p>
      </div>
    )
  }
  if (error) return <Alert variant="error">{error}</Alert>
  return children
}
