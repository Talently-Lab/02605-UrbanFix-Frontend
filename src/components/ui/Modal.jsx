import { useEffect, useId, useRef } from 'react'

export default function Modal({ open, title, onClose, children, footer }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Escape: en vez de dejar que el navegador cierre el diálogo por su cuenta, se pasa por onClose. Así quien lo
  // usa decide si se cierra (por ejemplo, ConfirmDialog no se cierra mientras está enviando).
  const handleCancel = (e) => {
    e.preventDefault()
    onClose()
  }

  // Cerrar al hacer clic en el fondo oscuro (fuera del contenido).
  const handleClick = (e) => {
    if (e.target === dialogRef.current) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={handleCancel}
      onClick={handleClick}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg p-0 shadow-xl backdrop:bg-surface-dark/60"
    >
      <div className="p-6">
        <h2 id={titleId} className="text-h5 font-semibold text-ink">
          {title}
        </h2>
        <div className="mt-3 text-body-sm text-ink-muted">{children}</div>
        {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </dialog>
  )
}
