import { useId, useState } from 'react'
import { buscarEnCatalogo } from '../../constants/barrios.js'

// Figma "Barrios donde trabajás": caja con los barrios elegidos como tags y un buscador.
// Varios barrios de CABA (D-038). Tocar un tag lo quita.
// `opciones` es el catálogo de GET /barrios ({ id, name }) y `value`, los ids elegidos: se envían tal cual
// al backend, así ningún barrio se pierde por una diferencia en cómo se escribe el nombre.
export default function BarriosSelector({ opciones = [], cargando = false, value, onChange, error }) {
  const [busqueda, setBusqueda] = useState('')
  const listaId = useId()
  const inputId = useId()
  const elegidos = value.map((id) => opciones.find((b) => b.id === id)).filter(Boolean)
  const disponibles = opciones.filter((b) => !value.includes(b.id))

  // Agrega el barrio si el texto coincide con uno del catálogo (al elegirlo de las sugerencias o al apretar Enter).
  const agregar = (texto) => {
    const barrio = buscarEnCatalogo(opciones, texto)
    if (!barrio) return false
    if (!value.includes(barrio.id)) onChange([...value, barrio.id])
    setBusqueda('')
    return true
  }

  const handleChange = (e) => {
    if (!agregar(e.target.value)) setBusqueda(e.target.value)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      agregar(busqueda)
    }
    // Borrar con el campo vacío quita el último barrio.
    if (e.key === 'Backspace' && !busqueda && value.length > 0) onChange(value.slice(0, -1))
  }

  return (
    <div>
      <label htmlFor={inputId} className="text-input leading-6 font-semibold text-ink">
        Barrios donde trabajás
      </label>
      <div
        className={`mt-2 flex min-h-12 flex-wrap items-center gap-1.5 rounded-[6px] border bg-surface-100 px-2 py-1.75 transition-colors focus-within:border-primary-hover ${
          error ? 'border-danger' : 'border-border-strong'
        }`}
      >
        {elegidos.map((barrio) => (
          <button
            key={barrio.id}
            type="button"
            onClick={() => onChange(value.filter((id) => id !== barrio.id))}
            aria-label={`Quitar ${barrio.name}`}
            className="h-8 rounded-full bg-primary-subtle px-3 text-[0.8125rem] leading-5 font-semibold text-primary hover:bg-surface-200"
          >
            {barrio.name}
          </button>
        ))}
        <input
          id={inputId}
          list={listaId}
          value={busqueda}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={cargando}
          placeholder={cargando ? 'Cargando barrios…' : 'Buscar barrio de CABA'}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={`${inputId}-ayuda${error ? ` ${inputId}-error` : ''}`}
          className="min-w-40 flex-1 bg-transparent px-1 text-input text-ink outline-none placeholder:text-ink-muted disabled:cursor-wait"
        />
        <datalist id={listaId}>
          {disponibles.map((barrio) => (
            <option key={barrio.id} value={barrio.name} />
          ))}
        </datalist>
      </div>
      <p id={`${inputId}-ayuda`} className="mt-2 text-[0.8125rem] leading-5 text-ink-muted">
        Podés elegir varios barrios de CABA. Tocá uno para quitarlo.
      </p>
      {error && (
        <p id={`${inputId}-error`} className="mt-1.5 text-body-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
