import { describedBy, fieldClassName } from './fieldStyles.js'
import FormField from './FormField.jsx'

export default function Select({
  label,
  name,
  error,
  hint,
  options,
  placeholder = 'Seleccioná una opción',
  className = '',
  alto = 'h-11',
  ...props
}) {
  return (
    <FormField label={label} name={name} error={error} hint={hint} className={className}>
      <select
        id={name}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(name, error, hint)}
        className={`${fieldClassName(error)} ${alto}`}
        {...props}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  )
}
