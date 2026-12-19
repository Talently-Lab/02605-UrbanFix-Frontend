import { ShieldCheck, UserRound } from 'lucide-react'
import { listarEspecialidades } from '../../constants/especialidades.js'

// Tarjeta seleccionable de "Elegir técnico" (Figma C3, componente Label: Default y Selected).
// Es un radio: con las flechas del teclado se pasa de un técnico a otro.
// Sin nombre ni iniciales: la búsqueda no los devuelve hasta que el técnico acepta (RN-015 y RN-032).
// PROVISORIO hasta que UX/UI rediseñe la tarjeta sin el nombre.
export default function TecnicoCard({ tecnico, name, checked, onChange }) {
  const { id, specialties, neighborhoods } = tecnico
  return (
    <label
      className={`relative flex cursor-pointer items-start gap-4 rounded-xl border-[1.5px] p-5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
        checked ? 'border-primary bg-primary-subtle' : 'border-surface-200 bg-surface-100 hover:border-border'
      }`}
    >
      <input type="radio" name={name} value={id} checked={checked} onChange={onChange} className="sr-only" />
      <span
        className="mt-1.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary bg-surface-100"
        aria-hidden="true"
      >
        {checked && <span className="h-3 w-3 rounded-full bg-primary" />}
      </span>
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-primary lg:h-12 lg:w-12 ${
          checked ? 'bg-surface-100' : 'bg-primary-subtle'
        }`}
        aria-hidden="true"
      >
        <UserRound className="h-5 w-5 lg:h-6 lg:w-6" />
      </span>
      <span className="flex min-w-0 flex-col gap-2">
        <span className="flex items-center gap-1">
          <span className="text-h5 text-ink">{listarEspecialidades(specialties)}</span>
          <ShieldCheck className="h-6 w-6 shrink-0 text-primary" strokeWidth={2} aria-label="Técnico aprobado" />
        </span>
        <span className="text-body text-ink">Trabaja en {neighborhoods.map((b) => b.name).join(', ')}</span>
      </span>
    </label>
  )
}
