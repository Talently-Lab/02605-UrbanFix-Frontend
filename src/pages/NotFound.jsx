import Logo from '../components/Logo.jsx'
import ButtonLink from '../components/ui/ButtonLink.jsx'

// Cualquier ruta que no existe. "Ir al inicio" lleva a "/", que redirige al login o al panel según la sesión.
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-surface-50 px-6 py-12 text-center">
      <Logo imgClassName="h-8" />
      <div className="flex max-w-md flex-col gap-2">
        <p className="text-caption font-semibold text-ink-muted">ERROR 404</p>
        <h1 className="text-h4 text-ink lg:text-h3">No encontramos esta página</h1>
        <p className="text-body text-ink-muted">Puede que el link esté mal escrito o que la página ya no exista.</p>
      </div>
      <ButtonLink to="/">Ir al inicio</ButtonLink>
    </main>
  )
}
