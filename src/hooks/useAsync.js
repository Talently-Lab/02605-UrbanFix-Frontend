import { useCallback, useEffect, useState } from 'react'

// Ejecuta una función async al montar el componente y devuelve { data, loading, error, recargar }.
// `fn` tiene que ser estable (definida fuera del componente o con useCallback), si no se vuelve a ejecutar
// en cada render. `recargar()` la vuelve a pedir sin borrar lo que ya se muestra (por ejemplo, después de
// cancelar una solicitud, para ver el estado nuevo).
export function useAsync(fn) {
  const [state, setState] = useState({ data: null, loading: true, error: '' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    // Si el componente se desmonta antes de que termine, no actualizamos un estado que ya no existe.
    let activo = true
    fn()
      .then((data) => activo && setState({ data, loading: false, error: '' }))
      .catch((err) => activo && setState({ data: null, loading: false, error: err.message }))
    return () => {
      activo = false
    }
  }, [fn, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])

  return { ...state, recargar }
}
