// Grupo de chips de selección única (Figma: Chip-selection, variantes Default y Selected).
// Son radios: con las flechas del teclado se pasa de una opción a otra.
// `conMarca={false}`: sin el círculo del radio, con aspecto de filtro (Figma: Filtros, Default y Selected).
// `enUnaFila`: en celular los chips quedan en una sola fila que se desliza de costado (en escritorio bajan de línea).
export default function ChipsSeleccion({
  name,
  options,
  value,
  onChange,
  enUnaFila = false,
  conMarca = true,
  className = '',
}) {
  return (
    <div
      className={`flex gap-2 ${enUnaFila ? 'flex-nowrap lg:flex-wrap [&>label]:shrink-0' : 'flex-wrap'} ${className}`}
    >
      {options.map((option) => {
        const elegido = value === option.value
        return (
          <label
            key={option.value}
            className={`relative inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] px-4 text-body-sm font-semibold text-ink transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
              elegido ? 'border-primary bg-primary-subtle' : 'border-surface-50 bg-surface-50 hover:border-border'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={elegido}
              onChange={onChange}
              className="sr-only"
            />
            {conMarca && (
              <span
                aria-hidden="true"
                className={`flex h-4 w-4 items-center justify-center rounded-full border bg-surface-100 ${
                  elegido ? 'border-primary' : 'border-border-strong'
                }`}
              >
                {elegido && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
              </span>
            )}
            {option.label}
          </label>
        )
      })}
    </div>
  )
}
