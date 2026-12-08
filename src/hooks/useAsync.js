import { useCallback, useEffect, useState } from 'react'

// Ejecuta una función async y devuelve { data, loading, error, recargar }.
// `fn` tiene que ser estable (definida fuera del componente o con useCallback): cuando cambia (por ejemplo,
// otro filtro), se vuelve a pedir y `loading` vuelve a true. `recargar()` la pide de nuevo sin borrar lo que
// ya se muestra (por ejemplo, después de cancelar una solicitud, para ver el estado nuevo).
export function useAsync(fn) {
  const [version, setVersion] = useState(0)
  // `fn` guarda a qué pedido corresponde el resultado: si no es el actual, todavía está cargando.
  const [state, setState] = useState({ data: null, error: '', fn: null })

  useEffect(() => {
    // Si el componente se desmonta o cambia el pedido antes de que termine, se descarta la respuesta.
    let activo = true
    fn()
      .then((data) => activo && setState({ data, error: '', fn }))
      .catch((err) => activo && setState({ data: null, error: err.message, fn }))
    return () => {
      activo = false
    }
  }, [fn, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  const loading = state.fn !== fn
  return { data: loading ? null : state.data, error: loading ? '' : state.error, loading, recargar }
}
