import { describedBy, fieldClassName } from './fieldStyles.js'
import FormField from './FormField.jsx'

export default function Textarea({ label, name, error, hint, rows = 4, className = '', ...props }) {
  return (
    <FormField label={label} name={name} error={error} hint={hint} className={className}>
      <textarea
        id={name}
        name={name}
        rows={rows}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy(name, error, hint)}
        className={`${fieldClassName(error)} resize-y py-2.5`}
        {...props}
      />
    </FormField>
  )
}
