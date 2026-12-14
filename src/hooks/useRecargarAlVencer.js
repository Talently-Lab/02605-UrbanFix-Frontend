import { useEffect } from 'react'

// Vuelve a pedir los datos cuando vence la próxima de estas fechas (por ejemplo, las 24 h de una oferta),
// así la pantalla no sigue mostrando una oferta vigente que ya venció. `recargar` tiene que ser estable
// (como el de useAsync). Se suma un segundo de margen para que el backend ya la considere vencida.
export function useRecargarAlVencer(fechas, recargar) {
  const clave = fechas.filter(Boolean).join(',')

  useEffect(() => {
    const ahora = Date.now()
    const futuras = clave ? clave.split(',').map(Date.parse).filter((t) => t > ahora) : []
    if (futuras.length === 0) return
    const id = setTimeout(recargar, Math.min(...futuras) - ahora + 1000)
    return () => clearTimeout(id)
  }, [clave, recargar])
}
