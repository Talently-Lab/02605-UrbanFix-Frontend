// Estructura común de los campos de formulario: etiqueta arriba, y abajo el mensaje de error y el texto de ayuda.
export default function FormField({ label, name, error, hint, className = '', children }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-label font-semibold text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-body-sm text-danger">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${name}-hint`} className="mt-2 text-[0.8125rem] leading-5 text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
